const User = require('../models/userModels');
const Recipe = require('../models/recipeModels');
const Favorite = require('../models/favoriteModels');
const Review = require('../models/reviewModels');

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

module.exports = {
    User,
    Recipe,
    Favorite,
    Review,
}