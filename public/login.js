
const form = document.getElementById("loginForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        message.textContent = "Please enter your email and password.";
        message.style.color = "red";
        return;
    }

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
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        const data = await response.json();

        if (response.ok && data.token) {

            // Save JWT token
            localStorage.setItem("token", data.token);

            // Check user role
            const role = data.user?.role;

            message.textContent = "Login successful! Redirecting...";
            message.style.color = "green";

            if (role === "admin") {
                window.location.href = "admin-dashboard.html";
            } else {
                window.location.href = "dashboard.html";
            }

        } else {
            message.textContent =
                data.message || "Login failed. Please check your details.";
            message.style.color = "red";
        }

    } catch (error) {
        console.error("Login error:", error);

        message.textContent =
            "Server connection failed. Please try again.";
        message.style.color = "red";
    }
});
