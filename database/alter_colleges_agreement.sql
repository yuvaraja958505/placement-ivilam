-- ==============================================================================
-- Database Migration: Add Agreement Document to Colleges
-- Description: Adds agreement_file, agreement_filename, and agreement_uploaded_at
--              to store institutional agreement / MOU PDF documents for colleges.
-- ==============================================================================

ALTER TABLE `colleges`
    ADD COLUMN IF NOT EXISTS `agreement_file` VARCHAR(255) NULL AFTER `pan_number`,
    ADD COLUMN IF NOT EXISTS `agreement_filename` VARCHAR(255) NULL AFTER `agreement_file`,
    ADD COLUMN IF NOT EXISTS `agreement_uploaded_at` DATETIME NULL AFTER `agreement_filename`;
