const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Recipe = sequelize.define(
  "Recipe",
  {
    recipeId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "userId",
      },
    },
    recipeTitle: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    difficulty: {
      type: DataTypes.ENUM("Easy", "Medium", "Hard"),
      allowNull: false,
      defaultValue: "Easy",
    },
    servings: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    cuisine: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    ingredients: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    preparationTime: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    cookingTime: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    instructions: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    dietaryPreference: {
      type: DataTypes.ENUM("Vegetarian", "Non-vegetarian", "Vegan", "Gluten-Free", "Dairy-Free", "Paleo", "Keto", "Other"),
      allowNull: false,
    }
  },
  {
    tableName: "recipes",
    timestamps: true,
  },
);

module.exports = Recipe;
