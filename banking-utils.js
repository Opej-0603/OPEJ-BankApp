// FinBank Banking Utilities - localStorage-based system
// All banking operations use localStorage for data persistence

const BankingSystem = {
  // Initialize default users on first load
  initializeUsers: function() {
    if (!localStorage.getItem('finbank_users')) {
      const defaultUsers = [
        {
          id: 'user_001',
          firstName: 'John',
          lastName: 'Doe',
          email: 'demo@finbank.com',
          password: 'Admin123!',
          phone: '+234 801 234 5678',
          accountNumber: '1234567890',
          balance: 50000.00,
          accountStatus: 'active',
          role: 'user',
          createdAt: new Date().toISOString()
        },
        {
          id: 'user_002',
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane@finbank.com',
          password: 'Password123!',
          phone: '+234 802 345 6789',
          accountNumber: '0987654321',
          balance: 75000.00,
          accountStatus: 'active',
          role: 'user',
          createdAt: new Date().toISOString()
        },
        {
          id: 'admin_001',
          firstName: 'Admin',
          lastName: 'User',
          email: 'admin@finbank.com',
          password: 'Admin123!',
          phone: '+234 800 000 0000',
          accountNumber: '9999999999',
          balance: 999999.99,
          accountStatus: 'active',
          role: 'admin',
          createdAt: new Date().toISOString()
        }
      ];
      localStorage.setItem('finbank_users', JSON.stringify(defaultUsers));
    }

    if (!localStorage.getItem('finbank_transactions')) {
      localStorage.setItem('finbank_transactions', JSON.stringify([]));
    }
  },

  // Generate unique transaction reference
  generateTransactionRef: function() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `FIN${timestamp}${random}`;
  },

  // Register new user
  registerUser: function(firstName, lastName, email, phone, password) {
    this.initializeUsers();
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    
    // Check if email already exists
    if (users.find(u => u.email === email)) {
      return { success: false, message: 'Email already registered' };
    }

    const newUser = {
      id: 'user_' + Date.now(),
      firstName: firstName,
      lastName: lastName,
      email: email,
      password: password,
      phone: phone,
      accountNumber: Math.random().toString().substring(2, 12),
      balance: 10000.00,
      accountStatus: 'active',
      role: 'user',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem('finbank_users', JSON.stringify(users));
    return { success: true, message: 'Registration successful', user: newUser };
  },

  // Login user
  loginUser: function(email, password) {
    this.initializeUsers();
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
      // Create session
      const session = {
        userId: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        accountNumber: user.accountNumber,
        loginTime: new Date().toISOString()
      };
      localStorage.setItem('finbank_session', JSON.stringify(session));
      return { success: true, message: 'Login successful', user: user };
    }

    return { success: false, message: 'Invalid email or password' };
  },

  // Get current session
  getSession: function() {
    const session = localStorage.getItem('finbank_session');
    return session ? JSON.parse(session) : null;
  },

  // Check if user is logged in
  isLoggedIn: function() {
    return this.getSession() !== null;
  },

  // Get current user details
  getCurrentUser: function() {
    this.initializeUsers();
    const session = this.getSession();
    if (!session) return null;

    const users = JSON.parse(localStorage.getItem('finbank_users'));
    return users.find(u => u.id === session.userId);
  },

  // Logout user
  logout: function() {
    localStorage.removeItem('finbank_session');
    window.location.href = 'login.html';
  },

  // Get all users (for admin)
  getAllUsers: function() {
    this.initializeUsers();
    return JSON.parse(localStorage.getItem('finbank_users'));
  },

  // Update user account (for admin)
  updateUserAccount: function(userId, action, amount = 0) {
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    const userIndex = users.findIndex(u => u.id === userId);

    if (userIndex === -1) {
      return { success: false, message: 'User not found' };
    }

    const user = users[userIndex];
    let transactionType = '';

    if (action === 'credit') {
      user.balance += parseFloat(amount);
      transactionType = 'Admin Credit';
    } else if (action === 'debit') {
      if (user.balance < amount) {
        return { success: false, message: 'Insufficient balance' };
      }
      user.balance -= parseFloat(amount);
      transactionType = 'Admin Debit';
    } else if (action === 'freeze') {
      user.accountStatus = 'frozen';
      return { success: true, message: 'Account frozen', user: user };
    } else if (action === 'unfreeze') {
      user.accountStatus = 'active';
      return { success: true, message: 'Account unfrozen', user: user };
    }

    if (transactionType) {
      const transaction = {
        reference: this.generateTransactionRef(),
        type: transactionType,
        amount: amount,
        userId: userId,
        timestamp: new Date().toISOString(),
        status: 'completed',
        description: `${transactionType} by admin`
      };
      this.addTransaction(transaction);
    }

    users[userIndex] = user;
    localStorage.setItem('finbank_users', JSON.stringify(users));
    return { success: true, message: 'Account updated', user: user };
  },

  // Transfer money between accounts
  transferMoney: function(senderEmail, recipientEmail, amount, description = '') {
    this.initializeUsers();
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    const senderIndex = users.findIndex(u => u.email === senderEmail);
    const recipientIndex = users.findIndex(u => u.email === recipientEmail);

    if (senderIndex === -1 || recipientIndex === -1) {
      return { success: false, message: 'Invalid recipient email' };
    }

    const sender = users[senderIndex];
    const recipient = users[recipientIndex];
    amount = parseFloat(amount);

    if (amount <= 0) {
      return { success: false, message: 'Amount must be greater than 0' };
    }

    if (sender.balance < amount) {
      return { success: false, message: 'Insufficient balance' };
    }

    // Process transfer
    sender.balance -= amount;
    recipient.balance += amount;
    users[senderIndex] = sender;
    users[recipientIndex] = recipient;
    localStorage.setItem('finbank_users', JSON.stringify(users));

    // Record transaction
    const transactionRef = this.generateTransactionRef();
    const transaction = {
      reference: transactionRef,
      type: 'transfer',
      amount: amount,
      senderEmail: senderEmail,
      recipientEmail: recipientEmail,
      timestamp: new Date().toISOString(),
      status: 'completed',
      description: description || `Transfer to ${recipient.firstName} ${recipient.lastName}`
    };
    this.addTransaction(transaction);

    return {
      success: true,
      message: 'Transfer successful',
      reference: transactionRef,
      newBalance: sender.balance
    };
  },

  // Pay bill
  payBill: function(senderEmail, billProvider, amount, reference) {
    this.initializeUsers();
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    const senderIndex = users.findIndex(u => u.email === senderEmail);

    if (senderIndex === -1) {
      return { success: false, message: 'User not found' };
    }

    const sender = users[senderIndex];
    amount = parseFloat(amount);

    if (amount <= 0) {
      return { success: false, message: 'Amount must be greater than 0' };
    }

    if (sender.balance < amount) {
      return { success: false, message: 'Insufficient balance' };
    }

    // Process payment
    sender.balance -= amount;
    users[senderIndex] = sender;
    localStorage.setItem('finbank_users', JSON.stringify(users));

    // Record transaction
    const transactionRef = this.generateTransactionRef();
    const transaction = {
      reference: transactionRef,
      type: 'bill_payment',
      amount: amount,
      userId: sender.id,
      billProvider: billProvider,
      billReference: reference,
      timestamp: new Date().toISOString(),
      status: 'completed',
      description: `${billProvider} payment - Ref: ${reference}`
    };
    this.addTransaction(transaction);

    return {
      success: true,
      message: 'Bill payment successful',
      reference: transactionRef,
      newBalance: sender.balance
    };
  },

  // Buy airtime
  buyAirtime: function(senderEmail, phoneNumber, amount, provider) {
    this.initializeUsers();
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    const senderIndex = users.findIndex(u => u.email === senderEmail);

    if (senderIndex === -1) {
      return { success: false, message: 'User not found' };
    }

    const sender = users[senderIndex];
    amount = parseFloat(amount);

    if (amount <= 0) {
      return { success: false, message: 'Amount must be greater than 0' };
    }

    if (sender.balance < amount) {
      return { success: false, message: 'Insufficient balance' };
    }

    // Process airtime purchase
    sender.balance -= amount;
    users[senderIndex] = sender;
    localStorage.setItem('finbank_users', JSON.stringify(users));

    // Record transaction
    const transactionRef = this.generateTransactionRef();
    const transaction = {
      reference: transactionRef,
      type: 'airtime',
      amount: amount,
      userId: sender.id,
      provider: provider,
      phoneNumber: phoneNumber,
      timestamp: new Date().toISOString(),
      status: 'completed',
      description: `${provider} airtime - ${phoneNumber}`
    };
    this.addTransaction(transaction);

    return {
      success: true,
      message: 'Airtime purchase successful',
      reference: transactionRef,
      newBalance: sender.balance
    };
  },

  // Add transaction to history
  addTransaction: function(transaction) {
    const transactions = JSON.parse(localStorage.getItem('finbank_transactions'));
    transactions.push(transaction);
    localStorage.setItem('finbank_transactions', JSON.stringify(transactions));
  },

  // Get user transactions
  getUserTransactions: function(userEmail, limit = 10) {
    const transactions = JSON.parse(localStorage.getItem('finbank_transactions'));
    const userTransactions = transactions.filter(t => 
      t.senderEmail === userEmail || 
      t.recipientEmail === userEmail ||
      (t.userId && this.getUserById(t.userId)?.email === userEmail)
    );
    return userTransactions.reverse().slice(0, limit);
  },

  // Get user by ID
  getUserById: function(userId) {
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    return users.find(u => u.id === userId);
  },

  // Get all transactions (for admin)
  getAllTransactions: function(limit = 50) {
    const transactions = JSON.parse(localStorage.getItem('finbank_transactions'));
    return transactions.reverse().slice(0, limit);
  },

  // Get dashboard stats (for admin)
  getDashboardStats: function() {
    const users = JSON.parse(localStorage.getItem('finbank_users'));
    const transactions = JSON.parse(localStorage.getItem('finbank_transactions'));

    const totalBalance = users.reduce((sum, u) => sum + u.balance, 0);
    const activeUsers = users.filter(u => u.accountStatus === 'active').length;
    const frozenAccounts = users.filter(u => u.accountStatus === 'frozen').length;
    const totalTransactions = transactions.length;

    return {
      totalUsers: users.length,
      activeUsers: activeUsers,
      frozenAccounts: frozenAccounts,
      totalBalance: totalBalance,
      totalTransactions: totalTransactions
    };
  },

  // Format currency
  formatCurrency: function(amount) {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  },

  // Format date
  formatDate: function(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  BankingSystem.initializeUsers();
});
