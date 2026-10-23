const API_URL = "https://crudcrud.com/api/9558b0084a7d43e7a15b236e0fa55dc5/products";
// const API_URL = "https://crudcrud.com/api/2de233aa859f4e4aab64f077e4d8d758/products";

let addProducts = [];

const form = document.getElementById("productForm");
const sellingPrice = document.getElementById("sellingPrice");
const productName = document.getElementById("product");
const productList = document.getElementById("productList");
const totalValue = document.getElementById("totalValue");
const submitBtn = document.getElementById("submitBtn");

// Fetch all products on initial page load
async function fetchProducts() {
    try {
        const response = await axios.get(API_URL);
        addProducts = response.data || [];
        displayProducts();
    } catch (error) {
        console.error("Error fetching products:", error);
    }
}

// Add Product
async function handleAddProduct(event) {
    event.preventDefault();

    const name = productName.value.trim();
    const price = sellingPrice.value.trim();

    // Validation
    if (!name || !price || isNaN(price) || Number(price) <= 0) {
        alert("Please enter a valid product name and positive selling price.");
        return;
    }

    const product = {
        name: name,
        price: Number(price)
    };

    // UI feedback: disable button and show loading state
    const originalBtnContent = submitBtn ? submitBtn.innerHTML : "Add Product";
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Adding...`;
    }

    try {
        const response = await axios.post(API_URL, product);
        console.log("Product Added Successfully!", response.data);

        // CrudCrud returns the saved object with _id
        addProducts.push(response.data);
        form.reset();
        displayProducts();
    } catch (error) {
        console.error("Error adding product:", error);
        alert("Could not add product. Please check the API endpoint and try again.");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnContent;
        }
    }
}

// Display Products
function displayProducts() {
    productList.innerHTML = "";

    if (addProducts.length === 0) {
        const emptyMessage = document.createElement("li");
        emptyMessage.className = "list-group-item p-4 text-secondary text-center";
        emptyMessage.textContent = "No products added yet.";
        productList.appendChild(emptyMessage);
    } else {
        addProducts.forEach((product) => {
            const li = document.createElement("li");
            li.className =
                "list-group-item d-flex justify-content-between align-items-center gap-3 p-4";

            const details = document.createElement("div");
            details.className = "text-break";

            const name = document.createElement("div");
            name.className = "fw-semibold";
            name.textContent = product.name;

            const price = document.createElement("div");
            price.className = "text-secondary";
            price.textContent =
                "Rs " + Number(product.price).toLocaleString("en-IN");

            details.appendChild(name);
            details.appendChild(price);

            const deleteBtn = document.createElement("button");
            deleteBtn.className = "btn btn-outline-danger rounded-3 flex-shrink-0";
            deleteBtn.textContent = "Delete Product";

            deleteBtn.addEventListener("click", () => {
                deleteProduct(product._id, deleteBtn);
            });

            li.appendChild(details);
            li.appendChild(deleteBtn);
            productList.appendChild(li);
        });
    }

    // Calculate total value
    const total = addProducts.reduce((sum, product) => {
        return sum + Number(product.price || 0);
    }, 0);

    totalValue.textContent =
        "Rs " +
        total.toLocaleString("en-IN", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });
}

// Delete Product
async function deleteProduct(id, button) {
    if (!id) {
        console.error("Product ID is missing.");
        return;
    }

    const originalText = button ? button.textContent : "Delete Product";
    if (button) {
        button.disabled = true;
        button.textContent = "Deleting...";
    }

    try {
        await axios.delete(`${API_URL}/${id}`);

        // Update UI only after successful deletion
        addProducts = addProducts.filter((product) => product._id !== id);
        displayProducts();
    } catch (error) {
        console.error("Error deleting product:", error);
        alert("Could not delete product. Please try again.");
        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}

// Form submit event
form.addEventListener("submit", handleAddProduct);

// Initial load
window.addEventListener("DOMContentLoaded", fetchProducts);
