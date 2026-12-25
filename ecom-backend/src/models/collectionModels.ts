const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Collection = sequelize.define(
  "Collection",
  {
    collectionId: {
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
      onDelete: "CASCADE",
    },
    collectionName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    tableName: "collections",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["userId", "collectionName"],
      },
    ],
  },
);

module.exports = Collection;