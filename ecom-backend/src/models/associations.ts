const User = require('../models/userModels');
const Recipe = require('../models/recipeModels');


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

module.exports = {
    User,
    Recipe
}