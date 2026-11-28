
/* ==========================================
   CAMPUS LOST AND FOUND PORTAL
   Frontend JavaScript
========================================== */


/* ==========================================
   HELPER FUNCTIONS
========================================== */

// Get saved login token
function getToken() {
    return localStorage.getItem("token");
}

// Show message
function showMessage(element, text, color = "red") {
    if (!element) return;

    element.textContent = text;
    element.style.color = color;
}

// Safely read JSON response
async function readResponse(response) {
    try {
        return await response.json();
    } catch (error) {
        return {};
    }
}

// Get items array from backend response
function getItemsArray(data) {
    if (Array.isArray(data)) {
        return data;
    }

    return Array.isArray(data.items) ? data.items : [];
}

// Get claims array from backend response
function getClaimsArray(data) {
    if (Array.isArray(data)) {
        return data;
    }

    return Array.isArray(data.claims) ? data.claims : [];
}

// Create an item card
function createItemCard(item) {
    const card = document.createElement("div");
    card.className = "item-card";

    const heading = document.createElement("h3");
    heading.textContent = item.title || "Untitled Item";

    const description = document.createElement("p");
    description.textContent = item.description || "No description available.";

    const location = document.createElement("p");
    location.textContent =
        "Location: " + (item.location || "Not specified");

    const type = document.createElement("p");
    type.textContent =
        "Type: " + (item.type || "Not specified");

    const category = document.createElement("p");
    category.textContent =
        "Category: " + (item.category || "Not specified");

    const status = document.createElement("p");
    status.textContent =
        "Status: " + (item.status || "Available");

    card.append(heading, description, location, category, type, status);

    if (item.type === "Found" && item.status !== "Claimed" && item._id) {
        const claimLink = document.createElement("a");
        claimLink.href = `claim.html?itemId=${encodeURIComponent(item._id)}`;
        claimLink.className = "dashboard-action";
        claimLink.textContent = "Claim this item";
        card.appendChild(claimLink);
    }

    return card;
}


/* ==========================================
   REGISTER
========================================== */

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");

        if (!name || !email || !password) {
            showMessage(message, "Please fill in all fields.");
            return;
        }

        showMessage(message, "Creating your account...", "blue");

        try {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            });

            const data = await readResponse(response);

            if (response.ok && data.success !== false) {
                showMessage(
                    message,
                    "Registration successful! Redirecting to login...",
                    "green"
                );

                registerForm.reset();

                setTimeout(() => {
                    window.location.href = "login.html";
                }, 1500);
            } else {
                showMessage(
                    message,
                    data.message || data.error || "Registration failed."
                );
            }

        } catch (error) {
            console.error("Registration error:", error);

            showMessage(
                message,
                "Unable to connect to the server."
            );
        }
    });
}


/* ==========================================
   LOGIN
========================================== */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const message = document.getElementById("message");

        if (!email || !password) {
            showMessage(message, "Please enter your email and password.");
            return;
        }

        showMessage(message, "Logging in...", "blue");

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await readResponse(response);

            if (response.ok && data.token) {
                localStorage.setItem("token", data.token);

                showMessage(
                    message,
                    "Login successful! Redirecting...",
                    "green"
                );

                window.location.href = "dashboard.html";
            } else {
                showMessage(
                    message,
                    data.message || data.error || "Login failed."
                );
            }

        } catch (error) {
            console.error("Login error:", error);

            showMessage(
                message,
                "Unable to connect to the server."
            );
        }
    });
}


/* ==========================================
   REPORT LOST OR FOUND ITEM
========================================== */

const itemForm = document.getElementById("itemForm");

if (itemForm) {
    const listingType = document.getElementById("listingType");
    const requestedType = new URLSearchParams(window.location.search).get("type");
    if (listingType && ["Lost", "Found"].includes(requestedType)) {
        listingType.value = requestedType;
    }

    itemForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const token = getToken();
        const itemMessage = document.getElementById("itemMessage");

        if (!token) {
            showMessage(
                itemMessage,
                "Please login before reporting an item."
            );

            window.location.href = "login.html";
            return;
        }

        const itemData = {
            title: document.getElementById("itemName").value.trim(),
            category: document.getElementById("category").value,
            description: document.getElementById("description").value.trim(),
            location: document.getElementById("location").value.trim(),
            date: document.getElementById("date").value,
            type: document.getElementById("listingType").value
        };

        const submitButton = itemForm.querySelector('button[type="submit"]');
        if (
            !itemData.title ||
            !itemData.category ||
            !itemData.description ||
            !itemData.location ||
            !itemData.date ||
            !itemData.type
        ) {
            showMessage(itemMessage, "Please fill in all fields.");
            return;
        }

        showMessage(itemMessage, "Submitting item...", "blue");
        if (submitButton) submitButton.disabled = true;

        try {
            const response = await fetch("/api/items", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(itemData)
            });

            const data = await readResponse(response);

            if (response.ok && data.success !== false) {
                showMessage(
                    itemMessage,
                    "Item reported successfully!",
                    "green"
                );

                itemForm.reset();
                if (listingType && ["Lost", "Found"].includes(requestedType)) {
                    listingType.value = requestedType;
                }
            } else {
                showMessage(
                    itemMessage,
                    data.message || data.error || "Unable to submit report."
                );
            }

        } catch (error) {
            console.error("Report item error:", error);

            showMessage(
                itemMessage,
                "Unable to connect to the server."
            );
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}


/* ==========================================
   SEARCH ITEMS
========================================== */

const searchForm = document.getElementById("searchForm");

if (searchForm) {
    searchForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const searchText = document
            .getElementById("searchInput")
            .value.trim()
            .toLowerCase();

        const searchType = document.getElementById("searchType").value;
        const searchCategory = document.getElementById("searchCategory").value.trim().toLowerCase();
        const searchLocation = document.getElementById("searchLocation").value.trim().toLowerCase();
        const results = document.getElementById("searchResults");

        if (!results) return;

        results.textContent = "Searching...";

        try {
            const response = await fetch("/api/items");
            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to fetch items."
                );
            }

            const items = getItemsArray(data);

            const filteredItems = items.filter((item) => {
                const title = (item.title || "").toLowerCase();
                const description = (item.description || "").toLowerCase();
                const category = (item.category || "").toLowerCase();
                const location = (item.location || "").toLowerCase();
                const type = item.type || "";

                const matchesText =
                    !searchText ||
                    title.includes(searchText) ||
                    description.includes(searchText);

                const matchesType =
                    !searchType || type === searchType;
                const matchesCategory =
                    !searchCategory || category.includes(searchCategory);
                const matchesLocation =
                    !searchLocation || location.includes(searchLocation);

                return matchesText && matchesType && matchesCategory && matchesLocation;
            });

            results.innerHTML = "";

            if (filteredItems.length === 0) {
                results.textContent = "No matching items found.";
                return;
            }

            filteredItems.forEach((item) => {
                results.appendChild(createItemCard(item));
            });

        } catch (error) {
            console.error("Search error:", error);

            results.textContent =
                "Unable to load items. Please check the server.";
        }
    });
}


/* ==========================================
   SUBMIT ITEM CLAIM
========================================== */

const claimForm = document.getElementById("claimForm");

if (claimForm) {
    const itemIdInput = document.getElementById("itemId");
    const selectedItemId = new URLSearchParams(window.location.search).get("itemId");
    if (itemIdInput && selectedItemId) itemIdInput.value = selectedItemId;

    claimForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const token = getToken();
        const claimMessage = document.getElementById("claimMessage");

        if (!token) {
            showMessage(
                claimMessage,
                "Please login before submitting a claim."
            );

            window.location.href = "login.html";
            return;
        }

        const claimData = {
            itemId: document.getElementById("itemId").value.trim(),
            claimDescription:
                document.getElementById("claimDescription").value.trim()
        };

        if (!claimData.itemId || !claimData.claimDescription) {
            showMessage(
                claimMessage,
                "Please fill in all claim details."
            );
            return;
        }

        showMessage(claimMessage, "Submitting claim...", "blue");

        try {
            const response = await fetch("/api/claims", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(claimData)
            });

            const data = await readResponse(response);

            if (response.ok && data.success !== false) {
                showMessage(
                    claimMessage,
                    "Claim submitted successfully!",
                    "green"
                );

                claimForm.reset();
            } else {
                showMessage(
                    claimMessage,
                    data.message || data.error || "Claim submission failed."
                );
            }

        } catch (error) {
            console.error("Claim error:", error);

            showMessage(
                claimMessage,
                "Unable to connect to the server."
            );
        }
    });
}


/* ==========================================
   DASHBOARD - MY ITEMS
========================================== */

const myItemsContainer = document.getElementById("myItems");

if (myItemsContainer) {
    async function loadMyItems() {
        const token = getToken();

        if (!token) {
            myItemsContainer.textContent =
                "Please login to view your items.";
            return;
        }

        myItemsContainer.textContent = "Loading your items...";

        try {
            const response = await fetch("/api/items/my-items", {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load your items."
                );
            }

            const items = getItemsArray(data);

            myItemsContainer.innerHTML = "";

            if (items.length === 0) {
                myItemsContainer.textContent =
                    "You have not reported any items yet.";
                return;
            }

            items.forEach((item) => {
                myItemsContainer.appendChild(createItemCard(item));
            });

        } catch (error) {
            console.error("My items error:", error);

            myItemsContainer.textContent =
                error.message || "Unable to load your items.";
        }
    }

    loadMyItems();
}


/* ==========================================
   DASHBOARD - MY CLAIMS
========================================== */

const myClaimsContainer = document.getElementById("myClaims");

if (myClaimsContainer) {
    async function loadMyClaims() {
        const token = getToken();

        if (!token) {
            myClaimsContainer.textContent =
                "Please login to view your claims.";
            return;
        }

        myClaimsContainer.textContent = "Loading your claims...";

        try {
            const response = await fetch("/api/claims/my-claims", {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load your claims."
                );
            }

            const claims = getClaimsArray(data);

            myClaimsContainer.innerHTML = "";

            if (claims.length === 0) {
                myClaimsContainer.textContent =
                    "You have not submitted any claims yet.";
                return;
            }

            claims.forEach((claim) => {
                const card = document.createElement("div");
                card.className = "item-card";

                const heading = document.createElement("h3");
                heading.textContent = claim.item
                    ? claim.item.title || "Item"
                    : "Item unavailable";

                const description = document.createElement("p");
                description.textContent =
                    "Your claim: " + (claim.claimDescription || "");

                const status = document.createElement("p");
                status.textContent =
                    "Status: " + (claim.status || "Pending");

                card.append(heading, description, status);
                myClaimsContainer.appendChild(card);
            });

        } catch (error) {
            console.error("My claims error:", error);

            myClaimsContainer.textContent =
                error.message || "Unable to load your claims.";
        }
    }

    loadMyClaims();
}


/* ==========================================
   HOMEPAGE - LATEST ITEMS
========================================== */

async function loadLatestItems() {
    const container = document.getElementById("latest-items");

    // Do nothing if this is not the homepage
    if (!container) return;

    container.textContent = "Loading items...";

    try {
        const response = await fetch("/api/items");
        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load items."
            );
        }

        const items = getItemsArray(data);

        container.innerHTML = "";

        if (items.length === 0) {
            container.textContent =
                "No items have been reported yet.";
            return;
        }

        items.slice(0, 6).forEach((item) => {
            container.appendChild(createItemCard(item));
        });

    } catch (error) {
        console.error("Latest items error:", error);

        container.textContent =
            "Unable to load items. Please check the server and database.";
    }
}

loadLatestItems();


/* ==========================================
   LOGOUT
========================================== */

const logoutButton =
    document.getElementById("logoutBtn") ||
    document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("token");
        window.location.href = "login.html";
    });
}
