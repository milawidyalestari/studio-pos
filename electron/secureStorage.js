/**
 * Secure Storage for Database Credentials
 * Uses Windows Credential Manager (or macOS Keychain/Linux Secret Service)
 * to store database passwords securely with machine-specific encryption
 */

const keytar = require('keytar');
const { machineIdSync } = require('node-machine-id');

const SERVICE_NAME = 'StudioPOS';

class SecureStorage {
  constructor() {
    // Get unique machine ID for account name
    this.accountName = `db-config-${machineIdSync()}`;
  }

  /**
   * Save database credentials securely
   * @param {Object} config - Database configuration object
   * @returns {Promise<boolean>} Success status
   */
  async saveCredentials(config) {
    try {
      // Store the entire config as JSON string in secure storage
      const configString = JSON.stringify(config);
      await keytar.setPassword(SERVICE_NAME, this.accountName, configString);
      console.log('✅ Database credentials saved securely');
      return true;
    } catch (error) {
      console.error('❌ Error saving credentials:', error);
      throw error;
    }
  }

  /**
   * Load database credentials from secure storage
   * @returns {Promise<Object>} Database configuration object
   */
  async loadCredentials() {
    try {
      const configString = await keytar.getPassword(SERVICE_NAME, this.accountName);
      
      if (configString) {
        const config = JSON.parse(configString);
        console.log('✅ Database credentials loaded from secure storage');
        return config;
      } else {
        console.log('ℹ️ No saved credentials found, using defaults');
        return this.getDefaultConfig();
      }
    } catch (error) {
      console.error('❌ Error loading credentials:', error);
      return this.getDefaultConfig();
    }
  }

  /**
   * Delete stored credentials
   * @returns {Promise<boolean>} Success status
   */
  async deleteCredentials() {
    try {
      const deleted = await keytar.deletePassword(SERVICE_NAME, this.accountName);
      if (deleted) {
        console.log('✅ Database credentials deleted');
      }
      return deleted;
    } catch (error) {
      console.error('❌ Error deleting credentials:', error);
      return false;
    }
  }

  /**
   * Get default database configuration
   * @returns {Object} Default config object
   */
  getDefaultConfig() {
    return {
      host: 'localhost',
      port: 5432,
      database: 'studiopos',
      user: 'postgres',
      password: ''
    };
  }

  /**
   * Check if credentials are saved
   * @returns {Promise<boolean>} True if credentials exist
   */
  async hasCredentials() {
    try {
      const configString = await keytar.getPassword(SERVICE_NAME, this.accountName);
      return configString !== null;
    } catch (error) {
      return false;
    }
  }
}

module.exports = SecureStorage;
