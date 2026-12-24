import { API_URL } from '@env';

export const URL = {
    // Health endpoint
    HEALTH: 'health',

    // Auth endpoints
    SIGNUP: 'v1/users/signup',
    LOGIN: 'v1/users/login',

    // User & Profile endpoints
    GET_PROFILE: 'v1/users/get/profile',
    UPDATE_PROFILE: 'v1/users/update/profile',
    /** GET `v1/users/:userId/recipes` */
    GET_USER_RECIPES: 'v1/users',

    // Recipe endpoints
    CREATE_RECIPE: 'v1/recipes/create',
    GET_ALL_RECIPES: 'v1/recipes/allRecipe',
    /** GET `v1/recipes/:recipeId` */
    GET_RECIPE_BY_ID: 'v1/recipes',
    /** PATCH `v1/recipes/edit/:recipeId` */
    UPDATE_RECIPE: 'v1/recipes/edit',
    /** DELETE `v1/recipes/delete/:recipeId` */
    DELETE_RECIPE: 'v1/recipes/delete',
} as const;

export const BASE_URL = API_URL || '';
