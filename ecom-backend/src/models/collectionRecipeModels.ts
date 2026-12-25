const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const CollectionRecipe = sequelize.define(
  "CollectionRecipe",
  {
    collectionRecipeId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    collectionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "collections",
        key: "collectionId",
      },
      onDelete: "CASCADE",
    },
    recipeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "recipes",
        key: "recipeId",
      },
      onDelete: "CASCADE",
    },
  },
  {
    tableName: "collection_recipes",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["collectionId", "recipeId"],
      },
    ],
  },
);

module.exports = CollectionRecipe;
