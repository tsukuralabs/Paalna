import { API_URL, BASE_URL as ENV_BASE_URL } from '@env';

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
    /** GET `v1/users/:userId/favorites` */
    GET_USER_FAVORITES: 'v1/users',

    // Favorite endpoints
    GET_FAVORITES: 'v1/favorites',
    /** POST `v1/favorites/add/:recipeId` */
    ADD_FAVORITE: 'v1/favorites/add',
    /** DELETE `v1/favorites/remove/:recipeId` */
    REMOVE_FAVORITE: 'v1/favorites/remove',

    // Collection endpoints
    COLLECTIONS: 'v1/collections',

    // Social endpoints
    SOCIAL_FOLLOW: 'v1/social/follow',
    SOCIAL_STATUS: 'v1/social/status',
    SOCIAL_USERS: 'v1/social/users',
    SOCIAL_FOLLOWING: 'v1/social/following',
    SOCIAL_FOLLOWERS: 'v1/social/followers',
    SOCIAL_CREATORS: 'v1/social/creators',
    SOCIAL_FEED: 'v1/social/feed',

    // Recipe endpoints
    CREATE_RECIPE: 'v1/recipes/create',
    GET_ALL_RECIPES: 'v1/recipes/allRecipe',
    SEARCH_RECIPES: 'v1/recipes/search',
    FILTER_RECIPES: 'v1/filter/recipes',
    /** GET `v1/recipes/category/:category` */
    CATEGORY_RECIPES: 'v1/recipes/category',
    /** GET `v1/recipes/:recipeId` */
    GET_RECIPE_BY_ID: 'v1/recipes',
    /** PATCH `v1/recipes/edit/:recipeId` */
    UPDATE_RECIPE: 'v1/recipes/edit',
    /** DELETE `v1/recipes/delete/:recipeId` */
    DELETE_RECIPE: 'v1/recipes/delete',

    // Review & Rating endpoints
    /** POST `v1/reviews/recipes/:recipeId` */
    CREATE_REVIEW: 'v1/reviews/recipes',
    /** GET `v1/reviews/recipes/:recipeId` */
    GET_RECIPE_REVIEWS: 'v1/reviews/recipes',
    /** PATCH `v1/reviews/:reviewId` */
    UPDATE_REVIEW: 'v1/reviews',
    /** DELETE `v1/reviews/:reviewId` */
    DELETE_REVIEW: 'v1/reviews',

    // Admin endpoints
    ADMIN_DASHBOARD: 'v1/admin/dashboard',
    ADMIN_USERS: 'v1/admin/users',
    ADMIN_RECIPES: 'v1/admin/recipes',
    ADMIN_REVIEWS: 'v1/admin/reviews',

    // Upload endpoints
    GENERATE_UPLOAD_URL: 'upload/presigned-url',
    GENERATE_DOWNLOAD_URL: 'upload/presigned-download-url',
} as const;

const rawBaseUrl = (ENV_BASE_URL || API_URL || '').replace(/\/+$/, '');

export const BASE_URL = rawBaseUrl
  ? rawBaseUrl.endsWith('/api')
    ? rawBaseUrl
    : `${rawBaseUrl}/api`
  : '';

export const API_URLS = {
  GENERATE_UPLOAD_URL: `${BASE_URL}/upload/presigned-url`,
  GENERATE_DOWNLOAD_URL: `${BASE_URL}/upload/presigned-download-url`,
} as const;
