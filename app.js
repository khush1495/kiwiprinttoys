var express = require('express');
var app = express();
var session = require('express-session');
var conn = require('./dbConfig');
var path = require('path');
const multer = require('multer');
const bcrypt = require('bcrypt');
const { isLoggedIn, isAdmin } = require('./middleware/auth');

app.use((req, res, next) => {
  res.locals.sess = req.session || {};
  next();
});

// === checkout toggles ===
const AUTO_CREATE_GUESTS =
  String(process.env.AUTO_CREATE_GUESTS || '').toLowerCase() === 'true';
const DEFAULT_TEMP_PASSWORD = '1234';

// Expose session + toggle to all EJS views (so checkout.ejs can use autoCreateGuests)
app.use((req, res, next) => {
  res.locals.session = req.session;
  res.locals.autoCreateGuests = AUTO_CREATE_GUESTS;
  next();
});

// Build a normalized shipping object from body (this submit) or session (previous step)
function getShipping(req) {
  const s = req.session.shipping || {};
  const b = req.body || {};
  const pick = (k, alts = []) => {
    for (const key of [k, ...alts]) {
      if (b[key]) return String(b[key]).trim();
      if (s[key]) return String(s[key]).trim();
    }
    return '';
  };
  return {
    firstName:  pick('firstName',  ['firstname','first_name']),
    lastName:   pick('lastName',   ['lastname','last_name']),
    email:      pick('email',      ['emailAddress']),
    phone:      pick('phone',      ['phoneNumber','mobile']),
    address:    pick('address',    ['street','address1']),
    city:       pick('city',       ['suburb','town']),
    region:     pick('region',     ['state','province']),
    postalCode: pick('postalCode', ['postcode','zip']),
    country:    pick('country',    ['countryRegion'])
  };
}
// ================= VIEW ENGINE =================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ================= STATIC =================
app.use(express.static(path.join(__dirname, "public")));

// ================= MULTER CONFIG =================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "public/uploads")); 
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// ================= SESSION (MUST BE BEFORE ROUTES) =================
app.set('trust proxy', 1);
app.use(session({
  secret: 'supersecretkey', 
  resave: false,
  saveUninitialized: true,
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());


// Initialize cart session globally
app.use((req, res, next) => {
  if (!req.session.cart) req.session.cart = [];
  res.locals.session = req.session;
  next();
});

// ================= ROUTES =================
const adminRoutes = require("./routes/admin");
app.use("/admin", adminRoutes);

const cartRoutes = require("./routes/cart");
app.use("/cart", cartRoutes);

const adminProducts = require("./routes/admin_products");
app.use("/admin/products", adminProducts);

const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

const customerRoutes = require('./routes/customer');
app.use('/customer', customerRoutes);

const slideshowRoutes = require("./routes/slideshow");
app.use("/slideshow", slideshowRoutes);

//================== Nodemailer ==================
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'youradminemail@gmail.com',
    pass: 'your-app-password'  // App Password from Google
  }
});

function notifyAdmin(subject, message) {
  const mailOptions = {
    from: '"KiwiPrintToys" <kiwiprinttoys@gmail.com>',
    to: 'kiwiprinttoys@gmail.com',
    subject: subject,
    text: message
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.error("Error sending admin email:", error);
    } else {
      console.log("✅ Admin notified:", info.response);
    }
  });
}


// Home page 
app.get("/", (req, res) => {
  const sql = "SELECT * FROM slideshow ORDER BY ID DESC";
  conn.query(sql, (err, results) => {
    if (err) {
      console.error("Error fetching slideshow:", err);
      return res.render("home", { slideshow: [] });
    }
    res.render("home", { slideshow: results });
  });
});

// Contact
app.get("/contact", (req, res) => {
  res.render("contact", {
    username: req.session.username || null,
    role: req.session.role || null
  });
});


// ABOUT US PAGE
app.get("/about", (req, res) => {
  res.render("about", { title: "About Us | KiwiPrint3DToys" });
});

// ================= PRODUCT SEARCH =================
app.get('/search', (req, res) => {
  const q = req.query.q ? req.query.q.trim() : '';

  if (!q) {
    return res.render('search', { products: [], q: '' });
  }

  const sql = "SELECT * FROM products WHERE name LIKE ? OR description LIKE ?";
  const searchTerm = `%${q}%`;

  conn.query(sql, [searchTerm, searchTerm], (err, results) => {
    if (err) {
      console.error("earch error:", err.message);
      return res.status(500).send("Database error");
    }

    console.log("Search for:", q, "results:", results.length);
    res.render('search', { products: results, q });
  });
});

// ================= SLIDESHOW ADMIN =================
// View slideshow management (admin only)
app.get('/slideshow', (req, res) => {
  if (req.session.role !== 'admin') return res.redirect('/login');

  conn.query('SELECT * FROM slideshow ORDER BY ID ASC', (err, rows) => {
    if (err) {
      console.error("DB Select Error:", err);
      return res.render('slideshowManage', { slideshow: [] });
    }
    res.render('slideshowManage', { slideshow: rows });
  });
});

// Add new slide
app.post('/slideshow/add', upload.single('image'), (req, res) => {
  if (!req.file) {
    console.error("No file uploaded");
    return res.redirect('/slideshow');
  }

  console.log("File uploaded:", req.file);

  const { caption_title, caption_body } = req.body;
  const imageUrl = `/uploads/${req.file.filename}`;  // <-- force /uploads/

  conn.query(
    'INSERT INTO slideshow (Image_Url, Caption_Title, Caption_Body) VALUES (?, ?, ?)',
    [imageUrl, caption_title, caption_body],
    (err) => {
      if (err) {
        console.error("DB Insert Error:", err);
        return res.status(500).send("Error adding slideshow image");
      }
      res.redirect('/slideshow');
    }
  );
});

// Update slide
app.post('/slideshow/update/:id', upload.single('image'), (req, res) => {
  if (req.session.role !== 'admin') return res.redirect('/login');

  const { caption_title, caption_body, oldPicture } = req.body;
  let imageUrl = oldPicture;

  if (req.file) {
    console.log("File uploaded (update):", req.file);
    imageUrl = `/uploads/${req.file.filename}`;
  }

  conn.query(
    'UPDATE slideshow SET Image_Url=?, Caption_Title=?, Caption_Body=? WHERE ID=?',
    [imageUrl, caption_title, caption_body, req.params.id],
    (err) => {
      if (err) {
        console.error("DB Update Error:", err);
        return res.status(500).send("Error updating slideshow");
      }
      res.redirect('/slideshow');
    }
  );
});

// Delete slide
app.post("/slideshow/delete/:id", (req, res) => {
  if (req.session.role !== "admin") return res.redirect("/login");

  conn.query("DELETE FROM slideshow WHERE ID=?", [req.params.id], (err) => {
    if (err) {
      console.error("DB Delete Error:", err);
      return res.status(500).send("Error deleting slideshow");
    }
    console.log("Slideshow deleted:", req.params.id);
    res.redirect("/slideshow");
  });
});
// ================= AUTH =================
app.get('/login',function(req,res){
    res.render("login");
});
app.get('/register',function(req,res){
    res.render("register",{title:'Register'});
});

app.get('/logout', (req, res) => {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error("Session destroy error:", err);
        return res.redirect('/');
      }
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  } else {
    res.redirect('/');
  }
});

app.post('/register', async (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password || !role) {
    return res.render('register', { error: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = `INSERT INTO users (username, email, password, role, status) VALUES (?, ?, ?, ?, 'pending')`;
    conn.query(sql, [username, email, hashedPassword, role], (err) => {
      if (err) {
        console.error("Registration error:", err);
        return res.render('register', { error: 'Registration failed (duplicate email?)' });
      }

      console.log("New user registered:", email);

      // Notify admin if customer registers
      if (role === 'customer') {
        notifyAdmin(
          'New Customer Registration - Pending Approval',
          `📌 A new customer has registered:\n\nName: ${username}\nEmail: ${email}\n\nStatus: Pending Approval`
        );
      }

      // Show success message on login page
      res.render('login', { 
        success: 'Account created successfully. Await admin approval before login.', 
        error: null 
      });
    });
  } catch (err) {
    console.error("Bcrypt error during registration:", err);
    res.render('register', { error: 'Server error during registration' });
  }
});

app.post('/auth', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.render('login', { error: 'Enter email and password' });
  }

  const sql = 'SELECT * FROM users WHERE email = ?';
  conn.query(sql, [email], async (err, results) => {
    if (err) throw err;

    if (results.length === 0) {
      return res.render('login', { error: 'Incorrect email or password' });
    }

    const user = results[0];
    let valid = false;

    if (user.password === password) {
      valid = true;
    } else {
      try {
        valid = await bcrypt.compare(password, user.password);
      } catch (e) {
        console.error("Bcrypt error:", e);
      }
    }

    if (valid) {
      req.session.loggedin = true;
      req.session.email = user.email;
      req.session.username = user.username;
      req.session.role = user.role;
      console.log("Login successful for:", user.email);
      return res.redirect('/membersOnly');
    }

    console.log("Invalid login for:", email);
    return res.render('login', { error: 'Incorrect email or password' });
  });
});

// Customer login route
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  const sql = 'SELECT * FROM customers WHERE email = ? LIMIT 1';
  conn.query(sql, [email], (err, results) => {
    if (err) {
      console.error("Login query error:", err);
      return res.status(500).send("Server error");
    }
    if (!results.length) {
      return res.status(401).send("Invalid email or password");
    }

    const user = results[0];
    // TODO: compare hashed password here if you have password column

    // Save session data
    req.session.customerNumber = user.customerNumber;
    req.session.username = user.customerName;
    req.session.email = email;

    console.log("Customer logged in:", user.customerName);
    console.log("Session saved:", req.session);

    res.redirect('/customerOnly');
  });
});

// ================= MEMBERS =================
app.get('/membersOnly', (req, res) => {
  console.log("/membersOnly hit →", req.session);

  if (!req.session.loggedin) return res.redirect('/login');

  if (req.session.role === "admin") {
    return res.render('adminOnly', { adminEmail: req.session.email });
  }

  // customer / guest with an email → show their orders
  const rawEmail = req.session.email || '';
  const email = String(rawEmail).trim().toLowerCase();

  const q = `
    SELECT id, product_name, quantity, status, created_at, delivery_address
    FROM orders
    WHERE LOWER(TRIM(email)) = ?
    ORDER BY created_at DESC
  `;
  conn.query(q, [email], (err, rows) => {
    if (err) {
      console.error("membersOnly orders error:", err);
      return res.render('customerOnly', {
        customerName: req.session.username || 'Customer',
        customerEmail: rawEmail,
        orders: []
      });
    }
    res.render('customerOnly', {
      customerName: req.session.username || 'Customer',
      customerEmail: rawEmail,
      orders: rows || []
    });
  });
});


// ========= CustomerOnly (alias; same behavior) =========
app.get('/customerOnly', (req, res) => {
  console.log("GET /customerOnly →", req.session);

  if (!req.session.loggedin) return res.redirect('/login');

  const rawEmail = req.session.email || '';
  const email = String(rawEmail).trim().toLowerCase();

  if (!email) {
    return res.render('customerOnly', {
      customerName: req.session.username || 'Customer',
      customerEmail: '',
      orders: []
    });
  }

  const q = `
    SELECT id, product_name, quantity, status, created_at, delivery_address
    FROM orders
    WHERE LOWER(TRIM(email)) = ?
    ORDER BY created_at DESC
  `;
  conn.query(q, [email], (err, rows) => {
    if (err) {
      console.error("customerOnly orders error:", err);
      return res.render('customerOnly', {
        customerName: req.session.username || 'Customer',
        customerEmail: rawEmail,
        orders: []
      });
    }
    res.render('customerOnly', {
      customerName: req.session.username || 'Customer',
      customerEmail: rawEmail,
      orders: rows || []
    });
  });
});

// Show account update page
app.get('/customer/update-account', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }

  res.render('customer/update-account', {
    user: req.session.user
  });
});

// Handle account update form submission
app.post('/customer/update-account', (req, res) => {
  const { name, email, password } = req.body;

  let sql, params;
  if (password && password.trim() !== "") {
    sql = "UPDATE users SET name=?, email=?, password=? WHERE id=?";
    params = [name, email, password, req.session.user.id];
  } else {
    sql = "UPDATE users SET name=?, email=? WHERE id=?";
    params = [name, email, req.session.user.id];
  }

  db.query(sql, params, (err) => {
    if (err) {
      console.error("Error updating account:", err);
      return res.render("customer/update-account", {
        user: req.session.user,
        error: "Update failed. Please try again."
      });
    }

    // update session with new values
    req.session.user.name = name;
    req.session.user.email = email;

    res.redirect('/customer/dashboard');
  });
});

// ================= PRODUCTS =================
app.get('/products', (req, res) => {
  conn.query('SELECT * FROM products', (err, result) => {
    if (err) throw err;
    res.render('productsList', { // render new template
      products: result,
      username: req.session.username || null,
      role: req.session.role || null
    });
  });
});

// Admin only: Add/Update/Delete products
app.get('/adminOnly', (req, res) => {
  if (req.user && req.user.isAdmin) {
    res.render('adminOnlyPage', { adminEmail: req.user.email });
  } else {
    res.redirect('/login'); // or send 403 Forbidden
  }
});

app.get('/product-management', function (req, res) {
    if (req.session.loggedin) {
        conn.query('SELECT * FROM products', function(err, results) {
            if (err) throw err;
            res.render('productManagement', { products: results });
        });
    } else {
        res.send('Please login to view this page!');
    }
});

app.post('/addproducts', upload.single('image'), (req, res) => {
  const { name, price, description } = req.body;
  const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

  console.log('Add Product Request:', { name, price, description, imagePath });

  const sql = 'INSERT INTO `products` (`name`, `price`, `description`, `image`) VALUES (?, ?, ?, ?)';
  conn.query(sql, [name, price, description, imagePath], (err, result) => {
    if (err) {
      console.error('Error inserting product:', err.message);
      return res.status(500).send('Database error: ' + err.message);
    }
    console.log('Product added successfully. Insert ID:', result.insertId);
    res.redirect('/product-management');
  });
});


app.post('/updateproduct', upload.single('image'), (req, res) => {
  const { id, name, price, description } = req.body;
  const imagePath = req.file ? '/uploads/' + req.file.filename : null;

  if (!id) {
    console.log("No product ID provided for update");
    return res.status(400).send("Product ID is required.");
  }

  let sql, params;

  if (imagePath) {
    sql = `UPDATE products SET name=?, price=?, description=?, image=? WHERE id=?`;
    params = [name, price, description, imagePath, id];
  } else {
    sql = `UPDATE products SET name=?, price=?, description=? WHERE id=?`;
    params = [name, price, description, id];
  }

  conn.query(sql, params, (err) => {
    if (err) {
      console.error("Error updating product:", err);s
      return res.status(500).send("Error updating product.");
    }
    console.log("Product updated successfully!");
    res.redirect('/product-management');
  });
});


app.post('/deleteproduct', (req, res) => {
  const { id } = req.body;

  console.log('Delete product request:', req.body);

  // Basic validation
  if (!id || id.trim() === '') {
    console.error('Delete failed: No ID provided');
    return res.status(400).send('Product ID is required to delete');
  }

  const sql = 'DELETE FROM `products` WHERE `ID` = ?';

  conn.query(sql, [id], (err, results) => {
    if (err) {
      console.error('Error deleting product:', err.message);
      return res.status(500).send('Database error: ' + err.message);
    }

    if (results.affectedRows === 0) {
      console.warn(`No product found with ID ${id} — nothing deleted`);
    } else {
      console.log(`Product ID ${id} deleted successfully. Rows affected: ${results.affectedRows}`);
    }

    res.redirect('/product-management');
  });
});

//==================AdminEnquires
app.get('/adminenquiries', isAdmin, (req, res) => {
  conn.query("SELECT * FROM contact_messages ORDER BY created_at DESC", (err, results) => {
    if (err) throw err;
    res.render("adminEnquiries", { enquiries: results });
  });
});

app.post('/adminenquiries/reply', isAdmin, (req, res) => {
  const { id, reply } = req.body;

  if (!id || !reply) {
    console.error("Missing data for reply");
    return res.status(400).send("Missing data");
  }

  conn.query(
    "UPDATE contact_messages SET reply=?, status='replied' WHERE id=?",
    [reply, id],
    (err) => {
      if (err) {
        console.error("DB Error:", err);
        return res.status(500).send("Database error.");
      }

      console.log(`Reply saved for enquiry ID: ${id}`);
      res.redirect('/adminenquiries');
    }
  );
});

app.post('/sendContact', (req, res) => {
  const { name, phone, email, subject, message } = req.body; // lowercase "name"
  if (!name || !email || !message) {
    return res.send("All fields are required.");
  }

  const fullName = `${name}`;
  const formattedMessage = `Phone: ${phone || 'N/A'} | Subject: ${subject || 'N/A'} | Message: ${message}`;

  conn.query(
    `INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)`,
    [fullName, email, formattedMessage],
    (err) => {
      if (err) return res.send("Database error.");

      // notify admin (only if you defined notifyAdmin)
      if (typeof notifyAdmin === "function") {
        notifyAdmin(
          'New Customer Enquiry',
          `Enquiry from ${fullName} (${email}):\n${formattedMessage}`
        );
      }

      res.send(`
        <script>
          alert("Thank you ${fullName}, your message has been sent!");
          window.location.href = "/contact";
        </script>
      `);
    }
  );
});

app.get('/adminorders', (req, res, next) => {
  req.url = '/orders';
  adminRoutes.handle(req, res, next);
});

app.get('/user-management', (req, res) => {
    if (req.session.loggedin) {
        conn.query('SELECT * FROM users', (err, results) => {
            if (err) {
                console.error("Error fetching users:", err);
                return res.send("Database error");
            }
            console.log("Loaded users:", results.length);
            res.render('userManagement', { users: results });
        });
    } else {
        res.send('Please login to view this page!');
    }
});

// Add new user
app.post('/addUser', (req, res) => {
    const { username, email, password, role } = req.body;
    console.log("AddUser POST body:", req.body);

    if (username && email && password && role) {
        const sql = 'INSERT INTO users (username, email, password, role, status) VALUES (?, ?, ?, ?, "pending")';
        conn.query(sql, [username, email, password, role], (err, result) => {
            if (err) {
                console.error("Error adding user:", err);
                return res.send("Database error");
            }
            console.log("User added, ID:", result.insertId);
            res.redirect('/user-management');			
        });
    } else {
        console.log("Missing fields:", req.body);
        res.send('All fields are required!');
    }
});

// Update username/password
app.post('/updateUser', (req, res) => {
    const { id, username, password } = req.body;
    console.log("UpdateUser POST body:", req.body);

    if (!id || !username) return res.send("ID and username required");

    const sql = password
        ? 'UPDATE users SET username = ?, password = ? WHERE id = ?'
        : 'UPDATE users SET username = ? WHERE id = ?';
    const params = password ? [username, password, id] : [username, id];

    conn.query(sql, params, (err, result) => {
        if (err) {
            console.error("Error updating user:", err);
            return res.send("Database error");
        }
        console.log("User updated ID:", id);
        res.redirect('/user-management');
    });
});

// Update role
app.post('/updateRole', (req, res) => {
    const { id, role } = req.body;
    console.log("UpdateRole POST body:", req.body);

    if (!id || !role) return res.send("ID and role required");

    conn.query('UPDATE users SET role = ? WHERE id = ?', [role, id], (err, result) => {
        if (err) {
            console.error("Error updating role:", err);
            return res.send("Database error");
        }
        console.log("Role updated for ID:", id);
        res.redirect('/user-management');
    });
});

// Update status
app.post('/updateStatus', (req, res) => {
    const { id, status } = req.body;
    console.log("UpdateStatus POST body:", req.body);

    if (!id || !status) return res.send("ID and status required");

    conn.query('UPDATE users SET status = ? WHERE id = ?', [status, id], (err, result) => {
        if (err) {
            console.error("Error updating status:", err);
            return res.send("Database error");
        }
        console.log("Status updated for ID:", id);
        res.redirect('/user-management');
    });
});

// Delete user
app.post('/deleteUser', (req, res) => {
    const { id } = req.body;
    console.log("DeleteUser POST body:", req.body);

    if (!id) return res.send("ID required");

    conn.query('DELETE FROM users WHERE id = ?', [id], (err, result) => {
        if (err) {
            console.error("Error deleting user:", err);
            return res.send("Database error");
        }
        console.log("User deleted ID:", id);
        res.redirect('/user-management');
    });
});


// ==================== CUSTOMIZE ====================
app.get("/customize", (req, res) => {
  res.render("customize", { title: "Customize | KiwiPrintToys", preview: null });
});

app.post("/customize", (req, res) => {
  const { product, color, size, text } = req.body;

  // build the customized product object
  const customizedItem = {
    name: product,
    color,
    size,
    customText: text || "",
    price: 0, // you can look up actual price from DB if needed
    qty: 1,
  };

  // Initialize cart if empty
  if (!req.session.cart) req.session.cart = [];

  // Push new customized item to the cart
  req.session.cart.push(customizedItem);

  console.log("🧩 Added customized item to cart:", customizedItem);
  console.log("🛒 Current cart:", req.session.cart);

  // Show confirmation or redirect to cart
  res.render("customize", {
    title: "Customize | KiwiPrintToys",
    preview: customizedItem,
    message: "Your customized item has been added to the cart!",
  });
});

// ============ Track orders by email (guest-friendly) ============
app.get('/orders', (req, res) => {
  const prefill = (req.session && req.session.email) ? req.session.email : '';
  res.render('ordersByEmail', { email: prefill, orders: null, error: null });
});

app.post('/orders', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (!email) {
    return res.render('ordersByEmail', { email: '', orders: [], error: 'Enter your email.' });
  }

  const sql = `
    SELECT id, customer_name, email, product_name, quantity, status, created_at, delivery_address
    FROM orders
    WHERE LOWER(email) = ?
    ORDER BY created_at DESC
  `;
  conn.query(sql, [email], (err, rows) => {
    if (err) {
      console.error('Order lookup error:', err);
      return res.render('ordersByEmail', { email, orders: [], error: 'Database error. Please try again.' });
    }
    res.render('ordersByEmail', { email, orders: rows || [], error: null });
  });
});

//==============CART==================
app.use((req, res, next) => {
  if (!req.session.cart) {
    console.log("Initializing empty cart session...");
    req.session.cart = [];
  }
  next();
});

// Update quantity
app.post("/cart/update/:id", (req, res) => {
  const productId = parseInt(req.params.id);
  const newQty = parseInt(req.body.quantity);

  if (!req.session.cart) req.session.cart = [];

  req.session.cart = req.session.cart.map(item => {
    if (item.id === productId) {
      return { ...item, quantity: newQty };
    }
    return item;
  });

  res.redirect("/cart");
});

// Remove item
app.post("/cart/remove/:id", (req, res) => {
  const productId = parseInt(req.params.id);

  if (!req.session.cart) req.session.cart = [];

  req.session.cart = req.session.cart.filter(item => item.id !== productId);

  res.redirect("/cart");
});

// Cart page
app.get("/cart", (req, res) => {
  const cartItems = req.session.cart || [];
  const totalPrice = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  
  res.render("cart", { cartItems, totalPrice });
});
function fullNameFromShipping(s) {
  const first = (s && s.firstName) ? String(s.firstName).trim() : '';
  const last  = (s && s.lastName)  ? String(s.lastName).trim()  : '';
  return (first + ' ' + last).trim();
}

// GET /shipping
app.get('/shipping', (req, res) => {
  res.render('shipping', {
    shipping: req.session.shipping || {},
    error: req.session.shippingError || null
  });
  delete req.session.shippingError;
});

// POST /shipping
app.post('/shipping', (req, res) => {
  req.session.shipping = {
    firstName:  (req.body.firstName  || '').trim(),
    lastName:   (req.body.lastName   || '').trim(),
    email:      (req.body.email      || '').trim(),
    phone:      (req.body.phone      || '').trim(),
    address:    (req.body.address    || '').trim(),
    city:       (req.body.city       || '').trim(),
    region:     (req.body.region     || '').trim(),
    postalCode: (req.body.postalCode || '').trim(),
    country:    (req.body.country    || '').trim()
  };
  if (!req.session.shipping.email) {
    req.session.shippingError = 'Please enter an email to continue.';
    return res.redirect('/shipping');
  }
  res.redirect('/checkout'); // or '/cart/checkout' depending on your setup
});

// ================= Checkout (Confirm & Pay) =================
app.get('/checkout', (req, res) => {
  if (!req.session.cart || !req.session.cart.length) return res.redirect('/cart');

  const cart = req.session.cart || [];
  const shipping = req.session.shipping || {};
  const subtotal = cart.reduce(
    (s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1),
    0
  );
  const shippingFee = 0; // add your own rules if needed
  const total = subtotal + shippingFee;

  const error = req.session.checkoutError || null;
  const notice = req.session.checkoutNotice || null;
  delete req.session.checkoutError;
  delete req.session.checkoutNotice;

  res.render('checkout', { cart, shipping, subtotal, shippingFee, total, error, notice });
});

// alias if any page still points to /cart/checkout
app.get('/cart/checkout', (_req, res) => res.redirect('/checkout'));

// one shared place-order handler
function placeOrderHandler(req, res) {
  const cart = req.session.cart || [];
  if (!cart.length) return res.redirect('/cart');

  const ship = getShipping(req);
  if (!ship.email) {
    req.session.checkoutError = 'Please add an email in Shipping.';
    return res.redirect('/shipping');
  }
  req.session.shipping = ship;

  const customerName = `${ship.firstName || ''} ${ship.lastName || ''}`.trim() || 'Customer';
const customerEmail = String(ship.email || '').trim().toLowerCase();
  const deliveryAddress = `${ship.firstName || ''} ${ship.lastName || ''}, ${ship.address || ''}, ${ship.city || ''} ${ship.region || ''} ${ship.postalCode || ''}, ${ship.country || ''}, ${ship.phone || ''}`
    .replace(/\s+/g, ' ')
    .trim();

  const wantsSignup = AUTO_CREATE_GUESTS
    ? true
    : req.body.signup === 'on' || req.body.signup === 'true' || req.body.signup === '1';

  const passwordToUse = AUTO_CREATE_GUESTS
    ? DEFAULT_TEMP_PASSWORD
    : (req.body.password || '').trim();

  const afterAuth = (accountCreated) => {
    const values = cart.map((it) => [
      customerName,
      customerEmail,
      it.name,
      it.quantity,
      'Pending',
      deliveryAddress,
    ]);
    const sql =
      'INSERT INTO orders (customer_name,email,product_name,quantity,status,delivery_address) VALUES ?';
    conn.query(sql, [values], (err) => {
      if (err) {
        console.error('Order insert error:', err);
        return res.status(500).send('Order error');
      }
      req.session.lastOrderInfo = {
        customerName,
        email: customerEmail,
        orderCount: cart.length,
        accountCreated,
        tempPassword: accountCreated && AUTO_CREATE_GUESTS ? DEFAULT_TEMP_PASSWORD : undefined,
      };
      req.session.cart = []; // clear
      res.redirect('/cart/checkout/confirm');
    });
  };

  if (req.session.loggedin && req.session.email === customerEmail) return afterAuth(false);
  if (!wantsSignup) return afterAuth(false);

  if (!AUTO_CREATE_GUESTS && passwordToUse.length < 4) {
    req.session.checkoutError =
      'Please choose a password (min 4 characters), or untick “Create an account”.';
    return res.redirect('/checkout');
  }

  // Create/login account
  conn.query('SELECT id FROM users WHERE email=? LIMIT 1', [customerEmail], (e, rows) => {
    if (e) {
      console.error('User check error:', e);
      return afterAuth(false);
    }
    if (rows && rows.length) {
      // exists → login
      req.session.loggedin = true;
      req.session.username = customerName;
      req.session.email = customerEmail;
      req.session.role = 'customer';
      return afterAuth(false);
    }
    // create
    conn.query(
      'INSERT INTO users (username,email,password,role,status) VALUES (?,?,?,?,?)',
      [customerName, customerEmail, passwordToUse, 'customer', 'active'],
      (e2) => {
        if (e2) {
          console.error('User create error:', e2);
          return afterAuth(false);
        }
        req.session.loggedin = true;
        req.session.username = customerName;
        req.session.email = customerEmail;
        req.session.role = 'customer';
        return afterAuth(true);
      }
    );
  });
}

app.post('/checkout', placeOrderHandler);

// ================= Confirm =================
app.get('/cart/checkout/confirm', (req, res) => {
  const info = req.session.lastOrderInfo || {};
  if (!info.customerName && !info.email) return res.redirect('/cart');
  res.render('checkoutConfirm', { info, session: req.session });
});

// ================= ERROR HANDLER =================
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// Start
app.listen(3000, () => console.log('Node app is running on port 3000'));
