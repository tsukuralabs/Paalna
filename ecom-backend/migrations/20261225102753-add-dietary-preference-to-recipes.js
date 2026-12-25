'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.addColumn("Recipes", "dietaryPreference", {
      type: Sequelize.ENUM("Vegetarian", "Non-vegetarian", "Vegan", "Gluten-Free", "Dairy-Free", "Paleo", "Keto", "Other"),
      allowNull: false
    })
  },

  async down(queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.removeColumn("Recipes", "dietaryPreference");
  }
};
