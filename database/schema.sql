-- ============================================================================
-- EstateAura MySQL Database Schema (estateaura_db)
-- Compatible with MySQL 8.0+ / MySQL Workbench
-- ============================================================================

CREATE DATABASE IF NOT EXISTS estateaura_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE estateaura_db;

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  role ENUM('USER', 'AGENT', 'ADMIN') NOT NULL DEFAULT 'USER',
  city VARCHAR(100) NULL,
  company_name VARCHAR(150) NULL,
  bio TEXT NULL,
  password_reset_token_hash VARCHAR(64) NULL,
  password_reset_expires_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_password_reset_token_hash (password_reset_token_hash),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 2. properties
CREATE TABLE IF NOT EXISTS properties (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  property_type ENUM('Apartment', 'Villa', 'Independent House', 'Plot', 'Commercial') NOT NULL,
  listing_type ENUM('Buy', 'Rent') NOT NULL,
  price BIGINT NOT NULL,
  city VARCHAR(100) NOT NULL,
  locality VARCHAR(150) NOT NULL,
  address VARCHAR(300) NOT NULL,
  bedrooms INT NOT NULL DEFAULT 0,
  bathrooms INT NOT NULL DEFAULT 0,
  area_sqft INT NOT NULL,
  furnishing ENUM('Furnished', 'Semi-Furnished', 'Unfurnished') NOT NULL DEFAULT 'Semi-Furnished',
  description TEXT NOT NULL,
  owner_name VARCHAR(120) NOT NULL,
  owner_phone VARCHAR(25) NOT NULL,
  owner_email VARCHAR(150) NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'SOLD', 'RENTED') NOT NULL DEFAULT 'PENDING',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  property_age VARCHAR(30) NULL,
  is_sample TINYINT(1) NOT NULL DEFAULT 0,
  rejection_reason VARCHAR(300) NULL,
  approved_by INT NULL,
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_properties_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_properties_user_id (user_id),
  INDEX idx_properties_city (city),
  INDEX idx_properties_locality (locality),
  INDEX idx_properties_listing_type (listing_type),
  INDEX idx_properties_property_type (property_type),
  INDEX idx_properties_price (price),
  INDEX idx_properties_status (status),
  INDEX idx_properties_featured (is_featured),
  INDEX idx_properties_created_at (created_at)
) ENGINE=InnoDB;

-- 3. property_images
CREATE TABLE IF NOT EXISTS property_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  property_id INT NOT NULL,
  file_path VARCHAR(300) NOT NULL,
  storage_provider VARCHAR(40) NOT NULL DEFAULT 'local',
  public_id VARCHAR(200) NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_property_images_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_property_images_property_id (property_id)
) ENGINE=InnoDB;

-- 4. favourites
CREATE TABLE IF NOT EXISTS favourites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  property_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_favourites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favourites_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_property_fav (user_id, property_id),
  INDEX idx_favourites_user_id (user_id),
  INDEX idx_favourites_property_id (property_id)
) ENGINE=InnoDB;

-- 5. enquiries
CREATE TABLE IF NOT EXISTS enquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  property_id INT NOT NULL,
  user_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'NEW',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiries_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  CONSTRAINT fk_enquiries_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_enquiries_property_id (property_id),
  INDEX idx_enquiries_user_id (user_id),
  INDEX idx_enquiries_created_at (created_at)
) ENGINE=InnoDB;

-- 6. amenities
CREATE TABLE IF NOT EXISTS amenities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_amenities_name (name)
) ENGINE=InnoDB;

-- 7. property_amenities
CREATE TABLE IF NOT EXISTS property_amenities (
  property_id INT NOT NULL,
  amenity_id INT NOT NULL,
  PRIMARY KEY (property_id, amenity_id),
  CONSTRAINT fk_prop_amenities_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  CONSTRAINT fk_prop_amenities_amenity FOREIGN KEY (amenity_id) REFERENCES amenities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. contact_messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_contact_messages_created_at (created_at)
) ENGINE=InnoDB;

-- 9. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  property_id INT NULL,
  kind VARCHAR(30) NOT NULL DEFAULT 'GENERAL',
  title VARCHAR(150) NOT NULL,
  message VARCHAR(500) NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL,
  INDEX idx_notifications_user_id (user_id),
  INDEX idx_notifications_property_id (property_id),
  INDEX idx_notifications_is_read (is_read),
  INDEX idx_notifications_created_at (created_at)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- Upgrading an EXISTING database: you don't need to run anything by hand.
-- On start-up the API (app/services/schema_guard.py) adds property_age,
-- is_sample, approved_by and approved_at, extends the status ENUM with SOLD and
-- RENTED, and creates the notifications table if they are missing. It never
-- drops or resets data. The equivalent manual statements are:
--
--   ALTER TABLE properties ADD COLUMN property_age VARCHAR(30) NULL;
--   ALTER TABLE properties ADD COLUMN is_sample TINYINT(1) NOT NULL DEFAULT 0;
--   ALTER TABLE properties ADD COLUMN approved_by INT NULL;
--   ALTER TABLE properties ADD COLUMN approved_at DATETIME NULL;
--   ALTER TABLE properties MODIFY COLUMN status
--     ENUM('PENDING','APPROVED','REJECTED','SOLD','RENTED') NOT NULL DEFAULT 'PENDING';
--   (plus the CREATE TABLE notifications above)
-- ----------------------------------------------------------------------------
