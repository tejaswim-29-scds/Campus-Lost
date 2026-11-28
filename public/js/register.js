
const form = document.getElementById("registerForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    // Check that all fields are filled
    if (!name || !email || !password) {
        message.textContent = "Please fill in all fields.";
        message.style.color = "red";
        return;
    }

    // Show loading message
    message.textContent = "Creating your account...";
    message.style.color = "blue";

    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (response.ok && data.success !== false) {
            message.textContent = "Registration successful! Redirecting to login...";
            message.style.color = "green";

            form.reset();

            // Redirect to login page after 1.5 seconds
            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

        } else {
            message.textContent =
                data.message || "Registration failed. Please try again.";
            message.style.color = "red";
        }

    } catch (error) {
        console.error("Registration error:", error);

        message.textContent =
            "Server connection failed. Please check your connection.";
        message.style.color = "red";
    }
});
