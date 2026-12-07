"""Mailjet Send API v3.1 delivery for account recovery messages."""

import base64
import html
import json
import ssl
from typing import Protocol
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPSHandler, HTTPRedirectHandler, Request, build_opener

from flask import current_app


MAILJET_SEND_API_URL = 'https://api.mailjet.com/v3.1/send'
MAX_MAILJET_RESPONSE_BYTES = 64 * 1024


class EmailDeliveryError(RuntimeError):
    """Raised when Mailjet does not accept the message."""


class EmailProvider(Protocol):
    def send(self, recipient: str, subject: str, text: str, html_body: str) -> None: ...


class _NoRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # Never forward Mailjet credentials to a redirected endpoint.
        return None


class MailjetEmailProvider:
    """Submit one message to Mailjet over verified HTTPS and Basic Auth."""

    def __init__(self, api_key: str, secret_key: str, sender_email: str, sender_name: str, timeout: int):
        self.api_key = api_key
        self.secret_key = secret_key
        self.sender_email = sender_email
        self.sender_name = sender_name
        self.timeout = timeout

    def send(self, recipient: str, subject: str, text: str, html_body: str) -> None:
        payload = {
            'Messages': [{
                'From': {'Email': self.sender_email, 'Name': self.sender_name},
                'To': [{'Email': recipient}],
                'Subject': subject,
                'TextPart': text,
                'HTMLPart': html_body,
            }],
        }
        credentials = f'{self.api_key}:{self.secret_key}'.encode('utf-8')
        authorization = base64.b64encode(credentials).decode('ascii')
        request = Request(
            MAILJET_SEND_API_URL,
            data=json.dumps(payload).encode('utf-8'),
            headers={
                'Authorization': f'Basic {authorization}',
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            method='POST',
        )

        try:
            opener = build_opener(
                _NoRedirectHandler,
                HTTPSHandler(context=ssl.create_default_context()),
            )
            with opener.open(request, timeout=self.timeout) as response:
                if not 200 <= response.status < 300:
                    raise EmailDeliveryError('Mailjet did not accept the message.')
                response_bytes = response.read(MAX_MAILJET_RESPONSE_BYTES + 1)
                if len(response_bytes) > MAX_MAILJET_RESPONSE_BYTES:
                    raise EmailDeliveryError('Mailjet returned an unexpected response.')
                try:
                    result = json.loads(response_bytes.decode('utf-8'))
                except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                    raise EmailDeliveryError('Mailjet returned an unexpected response.') from exc

                if not _mailjet_accepted(result, recipient):
                    raise EmailDeliveryError('Mailjet did not accept the message.')
        except (HTTPError, URLError, TimeoutError, OSError) as exc:
            # Never include provider response bodies, credentials, or reset data.
            raise EmailDeliveryError('Mailjet delivery request failed.') from exc


def _mailjet_accepted(result: object, recipient: str) -> bool:
    """Require Mailjet's message success status and a matching recipient result."""
    if not isinstance(result, dict):
        return False
    messages = result.get('Messages')
    if not isinstance(messages, list) or len(messages) != 1:
        return False
    message = messages[0]
    if not isinstance(message, dict) or message.get('Status') != 'success':
        return False
    recipients = message.get('To')
    if not isinstance(recipients, list):
        return False
    target = recipient.strip().casefold()
    return any(
        isinstance(item, dict)
        and isinstance(item.get('Email'), str)
        and item['Email'].strip().casefold() == target
        for item in recipients
    )


def is_password_reset_email_configured() -> bool:
    config = current_app.config
    try:
        timeout = int(config.get('EMAIL_API_TIMEOUT_SECONDS', 8))
    except (TypeError, ValueError):
        return False

    frontend_url = urlsplit(config.get('FRONTEND_URL', ''))
    frontend_url_is_safe = (
        frontend_url.scheme in ('http', 'https')
        and bool(frontend_url.netloc)
        and not frontend_url.query
        and not frontend_url.fragment
        and (config.get('APP_ENV') != 'production' or frontend_url.scheme == 'https')
    )
    return bool(
        config.get('MAILJET_API_KEY')
        and config.get('MAILJET_SECRET_KEY')
        and config.get('EMAIL_FROM')
        and config.get('EMAIL_FROM_NAME')
        and 1 <= timeout <= 30
        and frontend_url_is_safe
    )


def send_password_reset_email(recipient: str, reset_url: str) -> None:
    """Build a plain-text and HTML reset email and submit it to Mailjet."""
    if not is_password_reset_email_configured():
        raise EmailDeliveryError('Password reset email is not configured.')

    config = current_app.config
    safe_url = html.escape(reset_url, quote=True)
    ttl_minutes = config['PASSWORD_RESET_TOKEN_TTL_MINUTES']
    text = (
        'We received a request to reset your EstateAura password.\n\n'
        f'Use this one-time link within {ttl_minutes} minutes:\n'
        f'{reset_url}\n\n'
        'If you did not request this, you can ignore this email.'
    )
    html_body = (
        '<p>We received a request to reset your EstateAura password.</p>'
        f'<p>Use this one-time link within {ttl_minutes} minutes:</p>'
        f'<p><a href="{safe_url}">Reset your EstateAura password</a></p>'
        '<p>If you did not request this, you can ignore this email.</p>'
    )
    provider: EmailProvider = MailjetEmailProvider(
        api_key=config['MAILJET_API_KEY'],
        secret_key=config['MAILJET_SECRET_KEY'],
        sender_email=config['EMAIL_FROM'],
        sender_name=config['EMAIL_FROM_NAME'],
        timeout=int(config.get('EMAIL_API_TIMEOUT_SECONDS', 8)),
    )
    provider.send(recipient, 'Reset your EstateAura password', text, html_body)
