const User = require('../models/userModels');
const Recipe = require('../models/recipeModels');
const Favorite = require('../models/favoriteModels');
const Review = require('../models/reviewModels');
const Collection = require("../models/collectionModels");
const CollectionRecipe = require("../models/collectionRecipeModels");
const Follow = require("../models/followModels");

//* ----------One to Many: Recipe ownership-----------//
User.hasMany(Recipe, {
  foreignKey: "userId",
  as: "recipes",
  onDelete: "CASCADE",
});

Recipe.belongsTo(User, {
  foreignKey: "userId",
  as: "author",
});

//* ----------Many to Many: Favoourites-----------//
User.belongsToMany(Recipe, {
  through: "FavouriteRecipes",
  foreignKey: "userId",
  otherKey: "recipeId",
  as: "favouriteRecipes",
});

Recipe.belongsToMany(User, {
  through: "FavouriteRecipes",
  foreignKey: "recipeId",
  otherKey: "userId",
  as: "favouritedBy",
});

//* ----------Many to Many: Favourites-----------//
User.belongsToMany(Recipe, {
  through: Favorite,
  foreignKey: "userId",
  otherKey: "recipeId",
  as: "favoriteRecipes",
});

Recipe.belongsToMany(User, {
  through: Favorite,
  foreignKey: "recipeId",
  otherKey: "userId",
  as: "favoritedBy",
});

//* ----------One to One: Favorite-----------//

Favorite.belongsTo(Recipe, {
  foreignKey: "recipeId",
  as: "Recipe",
});

Favorite.belongsTo(User, {
  foreignKey: "userId",
  as: "User",
});

//* ----------One to Many: For checking recipe isFavorite-----------//
Recipe.hasMany(Favorite, {
  foreignKey: "recipeId",
  as: "favorites",
});

Favorite.belongsTo(Recipe, {
  foreignKey: "recipeId",
  as: "recipe",
});

//* ----------One to Many: Reviews-----------//
User.hasMany(Review, {
  foreignKey: "userId",
  as: "reviews",
  onDelete: "CASCADE",
});

Review.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

Recipe.hasMany(Review, {
  foreignKey: "recipeId",
  as: "reviews",
  onDelete: "CASCADE",
});

Review.belongsTo(Recipe, {
  foreignKey: "recipeId",
  as: "recipe",
});

//* ----------One to Many: User & Collections-----------//
User.hasMany(Collection, {
  foreignKey: "userId",
  as: "collections",
  onDelete: "CASCADE",
});

Collection.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

//* ----------Many to Many: Collections & Recipes-----------//
Collection.belongsToMany(Recipe, {
  through: CollectionRecipe,
  foreignKey: "collectionId",
  otherKey: "recipeId",
  as: "recipes",
});

Recipe.belongsToMany(Collection, {
  through: CollectionRecipe,
  foreignKey: "recipeId",
  otherKey: "collectionId",
  as: "collections",
});

//* ----------One to Many: CollectionRecipe-----------//
Collection.hasMany(CollectionRecipe, {
  foreignKey: "collectionId",
  as: "collectionRecipes",
  onDelete: "CASCADE",
});

CollectionRecipe.belongsTo(Collection, {
  foreignKey: "collectionId",
  as: "collection",
});

Recipe.hasMany(CollectionRecipe, {
  foreignKey: "recipeId",
  as: "collectionRecipes",
  onDelete: "CASCADE",
});

CollectionRecipe.belongsTo(Recipe, {
  foreignKey: "recipeId",
  as: "recipe",
});

//* ----------Many to Many: User Follows-----------//
User.belongsToMany(User, {
  through: Follow,
  foreignKey: "followerId",
  otherKey: "followingId",
  as: "following",
});

User.belongsToMany(User, {
  through: Follow,
  foreignKey: "followingId",
  otherKey: "followerId",
  as: "followers",
});

User.hasMany(Follow, {
  foreignKey: "followerId",
  as: "followingLinks",
  onDelete: "CASCADE",
});

User.hasMany(Follow, {
  foreignKey: "followingId",
  as: "followerLinks",
  onDelete: "CASCADE",
});

Follow.belongsTo(User, {
  foreignKey: "followerId",
  as: "follower",
});

Follow.belongsTo(User, {
  foreignKey: "followingId",
  as: "followingUser",
});

module.exports = {
  User,
  Recipe,
  Favorite,
  Review,
  Collection,
  CollectionRecipe,
  Follow,
}