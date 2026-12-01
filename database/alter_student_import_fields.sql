-- ==============================================================================
-- Database Migration: Student Import Fields Support
-- Description: Ensures mobile, alt_mobile, address, and aadhar_number columns 
--              exist and are properly typed for student Excel import functionality.
-- ==============================================================================

-- 1. Ensure students table has mobile, alt_mobile, address, and aadhar_number
ALTER TABLE `students`
    ADD COLUMN IF NOT EXISTS `mobile` VARCHAR(20) NOT NULL AFTER `blood_group`,
    ADD COLUMN IF NOT EXISTS `alt_mobile` VARCHAR(20) NULL AFTER `mobile`,
    ADD COLUMN IF NOT EXISTS `aadhar_number` VARCHAR(50) NULL AFTER `alt_mobile`,
    ADD COLUMN IF NOT EXISTS `address` TEXT NULL AFTER `email`;

-- 2. Modify existing columns if they already exist to ensure adequate length
ALTER TABLE `students`
    MODIFY COLUMN `mobile` VARCHAR(20) NOT NULL,
    MODIFY COLUMN `alt_mobile` VARCHAR(20) NULL,
    MODIFY COLUMN `aadhar_number` VARCHAR(50) NULL,
    MODIFY COLUMN `address` TEXT NULL;

-- 3. Ensure users table has phone column for student login contact sync
ALTER TABLE `users`
    ADD COLUMN IF NOT EXISTS `phone` VARCHAR(20) NULL AFTER `email`;

ALTER TABLE `users`
    MODIFY COLUMN `phone` VARCHAR(20) NULL;
