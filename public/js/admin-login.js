
const form = document.getElementById("adminLoginForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "Logging in...";
    message.style.color = "blue";

    try {
        const response = await fetch(
            "https://campus-lost-4.onrender.com/api/auth/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            }
        );

        const data = await response.json();

        if (response.ok && data.token) {
            if (data.user?.role !== "admin") {
                message.textContent = "Access denied. Admin account required.";
                message.style.color = "red";
                return;
            }

            localStorage.setItem("token", data.token);

            message.textContent = "Admin logged in successfully!";
            message.style.color = "green";

            window.location.href = "admin-dashboard.html";
        } else {
            message.textContent =
                data.message || "Invalid admin email or password.";
            message.style.color = "red";
        }
    } catch (error) {
        console.error("Admin login error:", error);

        message.textContent =
            "Server connection failed. Please try again.";
        message.style.color = "red";
    }
});
