require('dotenv').config();

console.log('🔍 Testing MongoDB Atlas Connection (Fixed)...');

const mongoose = require('mongoose');

// Mask the password for security
const maskedURI = process.env.MONGODB_URI.replace(
    /:\/\/([^:]+):([^@]+)@/, 
    '://$1:****@'
);
console.log('Using:', maskedURI);

async function testConnection() {
    try {
        console.log('\n🔗 Connecting to MongoDB Atlas...');
        
        // For mongoose 6.x and above (simpler connection)
        await mongoose.connect(process.env.MONGODB_URI);
        
        console.log('✅ SUCCESS: Connected to MongoDB Atlas!');
        
        // Check connection state
        console.log(`📊 Connection state: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
        console.log(`📊 Database: ${mongoose.connection.db.databaseName}`);
        
        // Test database operations
        console.log('\n🧪 Testing database operations...');
        
        // Define a simple schema
        const testSchema = new mongoose.Schema({
            test: String,
            createdAt: { type: Date, default: Date.now }
        });
        
        // Use the model (it will create collection if it doesn't exist)
        const Test = mongoose.model('ConnectionTest', testSchema);
        
        // Create a document
        const doc = new Test({ test: 'Connection working!' });
        await doc.save();
        console.log(`✅ Created document with ID: ${doc._id}`);
        
        // Read it back
        const found = await Test.findById(doc._id);
        console.log(`✅ Read document: "${found.test}"`);
        
        // Count documents
        const count = await Test.countDocuments();
        console.log(`📊 Total test documents: ${count}`);
        
        // Clean up
        await Test.deleteOne({ _id: doc._id });
        console.log('🧹 Cleaned up test document');
        
        // List all collections
        const collections = await mongoose.connection.db.listCollections().toArray();
        console.log(`\n📁 Collections in database: ${collections.length}`);
        collections.forEach(col => console.log(`  - ${col.name}`));
        
        // Close connection
        await mongoose.connection.close();
        console.log('\n🎉 All tests passed! Ready to use with Discord bot.');
        
    } catch (error) {
        console.error('\n❌ CONNECTION FAILED:');
        console.error('Error:', error.message);
        
        if (error.name === 'MongoServerSelectionError') {
            console.log('\n🔧 Atlas Troubleshooting:');
            console.log('1. Go to MongoDB Atlas → Network Access');
            console.log('2. Click "Add IP Address"');
            console.log('3. Click "Allow Access from Anywhere" (0.0.0.0/0)');
            console.log('4. Click "Confirm"');
            console.log('\n5. Wait 1-2 minutes for changes to take effect');
        }
        
        if (error.message.includes('bad auth') || error.message.includes('authentication')) {
            console.log('\n🔧 Authentication Error:');
            console.log('1. Go to MongoDB Atlas → Database Access');
            console.log('2. Check if user "savsclusterwow" exists');
            console.log('3. Make sure password is correct');
            console.log('4. User should have "Read and write to any database" privileges');
        }
        
        process.exit(1);
    }
}

// Run the test
testConnection();