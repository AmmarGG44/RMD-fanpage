// ===== FIREBASE FUNCTIONS v8 =====

console.log("Firebase db is:", typeof db !== 'undefined' ? "LOADED" : "NOT LOADED");

// 1. Login user from Firebase
function loginUser(email, password) {
    console.log("Attempting login with:", email);
    
    if (!db) {
        alert("❌ Database not connected. Please refresh page.");
        return;
    }
    
    // Search for user in Firestore
    db.collection("users")
        .where("email", "==", email)
        .where("password", "==", password)
        .get()
        .then((snapshot) => {
            if (!snapshot.empty) {
                const user = snapshot.docs[0].data();
                console.log("✅ Login successful:", user);
                alert(`✅ Welcome back, ${user.username}!`);
                
                // Store user in localStorage
                localStorage.setItem('loggedInUser', JSON.stringify({
                    username: user.username,
                    email: user.email,
                    gender: user.gender,
                    age: user.age
                }));
                
                // Redirect to home page
                window.location.href = "home.html";
            } else {
                alert("❌ Invalid email or password");
            }
        })
        .catch((error) => {
            console.error("❌ Login error:", error);
            alert("❌ Login failed: " + error.message);
        });
}

// 2. Save new user to Firebase (Signup)
function saveUserToFirebase(username, email, password, gender, age) {
    console.log("Attempting to save new user...");
    
    if (!db) {
        alert("❌ Database not connected. Please refresh page.");
        return;
    }
    
    // Check if email already exists
    db.collection("users")
        .where("email", "==", email)
        .get()
        .then((snapshot) => {
            if (!snapshot.empty) {
                alert("❌ Email already registered. Please login.");
                return;
            }
            
            // Add new user
            db.collection("users").add({
                username: username,
                email: email,
                password: password,
                gender: gender,
                age: age,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            })
            .then((docRef) => {
                console.log("✅ User registered with ID:", docRef.id);
                alert("✅ Account created successfully! You can now login.");
                
                // Switch back to login form
                $('#signupForm').hide();
                $('#loginForm').show();
                $('#loginForm')[0].reset();
            })
            .catch((error) => {
                console.error("❌ Error adding document:", error);
                alert("❌ Error: " + error.message);
            });
        })
        .catch((error) => {
            console.error("❌ Error checking email:", error);
            alert("❌ Error: " + error.message);
        });
}

// 3. Load match from Firebase
function loadMatchFromFirebase() {
    console.log("Attempting to load matches from Firebase...");
    
    if (!db) {
        console.error("❌ db is not defined!");
        useDefaultMatchData();
        return;
    }
    
    db.collection("matches").orderBy("date").limit(1).get()
        .then((snapshot) => {
            console.log("✅ Firebase query successful");
            console.log("Found", snapshot.size, "matches");
            
            if (!snapshot.empty) {
                const match = snapshot.docs[0].data();
                console.log("✅ Match data:", match);
                updateMatchDisplay(match);
            } else {
                console.warn("⚠️ No matches found in database");
                useDefaultMatchData();
            }
        })
        .catch((error) => {
            console.error("❌ Firebase error:", error);
            useDefaultMatchData();
        });
}

function updateMatchDisplay(match) {
    console.log("Updating display with:", match);
    
    $('#opponent-name').text(match.opponent || "Real Betis");
    $('#match-competition').text(match.competition || "La Liga");
    $('#match-date').text(match.date || "2026-01-04");
    $('#match-time').text(match.time || "5:15 PM");
    $('#match-venue').text(match.venue || "Santiago Bernabéu");
}

function useDefaultMatchData() {
    console.log("Using default match data");
    $('#opponent-name').text("Real Betis");
    $('#match-competition').text("La Liga");
    $('#match-date').text("January 4, 2026");
    $('#match-time').text("5:15 PM");
    $('#match-venue').text("Santiago Bernabéu");
}

// ===== FORM HANDLING =====

$(document).ready(function() {
    console.log("✅ jQuery ready");
    console.log("✅ Firebase db:", db ? "Connected" : "Not connected");
    
    // Test Firebase connection
    if (db) {
        console.log("✅ Firebase is ready to use!");
    } else {
        console.error("❌ Firebase failed to load!");
        alert("Warning: Firebase not connected. Some features may not work.");
    }
    
    // Toggle between login and signup forms
    $('#showSignup').on('click', function(e) {
        e.preventDefault();
        $('#loginForm').hide();
        $('#signupForm').show();
    });
    
    $('#showLogin').on('click', function(e) {
        e.preventDefault();
        $('#signupForm').hide();
        $('#loginForm').show();
    });
    
    // Handle login form
    $('#loginForm').on('submit', function(e) {
        e.preventDefault();
        
        const email = $('#email').val();
        const password = $('#password').val();
        
        // Validation
        if (!email || !email.includes('@')) {
            alert("Please enter a valid email");
            return;
        }
        
        if (!password || password.length < 6) {
            alert("Password must be at least 6 characters");
            return;
        }
        
        loginUser(email, password);
    });
    
    // Handle signup form
    $('#signupButton').on('click', function() {
        const username = $('#signupUsername').val();
        const email = $('#signupEmail').val();
        const password = $('#signupPassword').val();
        const gender = $('input[name="gender"]:checked').val();
        const age = $('input[name="age"]:checked').val();
        
        // Validation
        if (!username || username.length < 3) {
            alert("Username must be at least 3 characters");
            return;
        }
        
        if (!email.includes('@')) {
            alert("Please enter a valid email");
            return;
        }
        
        if (!password || password.length < 6) {
            alert("Password must be at least 6 characters");
            return;
        }
        
        if (!gender || !age) {
            alert("Please select gender and age");
            return;
        }
        
        saveUserToFirebase(username, email, password, gender, age);
    });
    
    // Load match data on home page
    if (window.location.pathname.includes('home.html')) {
        loadMatchFromFirebase();
        loadMatchWithAJAX(); // <-- ADDED THIS LINE
    }
    
    // ===== SHOPPING CART =====
    
    $('.buy-button').on('click', function() {
        const productCard = $(this).closest('.product-card');
        const productId = productCard.data('id');
        const productName = productCard.data('name');
        const productPrice = parseFloat(productCard.data('price'));
        const productImage = productCard.data('image');

        addToCart(productId, productName, productPrice, productImage);
    });
    
    $(document).on('click', '.remove-button', function() {
        const itemId = $(this).data('id');
        removeFromCart(itemId);
    });
    
    $('.checkout-button').on('click', function() {
        if (cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }
        
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        alert(`Thank you for your purchase! Total: €${total.toFixed(2)}\n`);
        cart = [];
        updateCartDisplay();
    });
});

// ===== SHOPPING CART FUNCTIONS =====

let cart = [];

function addToCart(id, name, price, image) {
    const existingItem = cart.find(item => item.id === id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: id,
            name: name,
            price: price,
            image: image,
            quantity: 1
        });
    }
    
    updateCartDisplay();
    showAddToCartMessage(name);
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    updateCartDisplay();
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const cartCount = document.getElementById('cart-count');
    
    if (!cartItems || !cartTotal || !cartCount) return;
    
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        cartTotal.textContent = '0.00';
        cartCount.textContent = '(0)';
        return;
    }
    
    let total = 0;
    let count = 0;
    
    cart.forEach(item => {
        total += item.price * item.quantity;
        count += item.quantity;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <img src="${item.image}" alt="${item.name}" class="cart-item-image">
            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <p>€${item.price} x ${item.quantity}</p>
            </div>
            <button class="remove-button" data-id="${item.id}">
                <i class="fa-solid fa-trash"></i>
            </button>
        `;
        cartItems.appendChild(cartItem);
    });
    
    cartTotal.textContent = total.toFixed(2);
    cartCount.textContent = `(${count})`;
    
    document.querySelectorAll('.remove-button').forEach(button => {
        button.addEventListener('click', function() {
            const itemId = this.dataset.id;
            removeFromCart(itemId);
        });
    });
}

function showAddToCartMessage(productName) {
    const notification = document.createElement('div');
    notification.className = 'cart-notification';
    notification.innerHTML = `<p>✅ Added ${productName} to cart!</p>`;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// ===== SIMPLE AJAX EXAMPLE =====
function loadMatchWithAJAX() {
    console.log("Loading match with AJAX...");
    
    $.ajax({
        url: 'matches.json',  // Your JSON file
        type: 'GET',
        dataType: 'json',
        success: function(match) {
            console.log("✅ AJAX success! Data:", match);
            
            // Update the page with JSON data
            $('#opponent-name').text(match.opponent);
            $('#match-competition').text(match.competition);
            $('#match-date').text(match.date);
            $('#match-time').text(match.time);
            $('#match-venue').text(match.venue);
            
            console.log("Page updated with AJAX data!");
        },
        error: function(xhr, status, error) {
            console.error("❌ AJAX error:", error);
            console.log("Using default data instead...");
        }
    });
}
