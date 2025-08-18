// Test Script for Carbon Footprint Tracker Fixes
// Open browser console and run this script to test functionality

console.log("🧪 Carbon Footprint Tracker - Testing Fixes");

// Test 1: Check if all required libraries are loaded
function testLibrariesLoaded() {
  console.log("\n📚 Testing Library Loading:");
  
  const tests = [
    { name: "Supabase", check: () => typeof window.supabase !== 'undefined' },
    { name: "Chart.js", check: () => typeof Chart !== 'undefined' },
    { name: "jsPDF", check: () => typeof window.jspdf !== 'undefined' },
    { name: "XLSX (Excel)", check: () => typeof XLSX !== 'undefined' }
  ];
  
  tests.forEach(test => {
    const result = test.check();
    console.log(`${result ? '✅' : '❌'} ${test.name}: ${result ? 'Loaded' : 'Not loaded'}`);
  });
}

// Test 2: Check if Supabase connection is working
async function testSupabaseConnection() {
  console.log("\n🔗 Testing Supabase Connection:");
  
  if (typeof supabase === 'undefined' || !supabase) {
    console.log("❌ Supabase client not initialized");
    return false;
  }
  
  try {
    // Test connection by checking auth state
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.log(`⚠️ Supabase connected but auth error: ${error.message}`);
    } else {
      console.log(`✅ Supabase connection successful`);
      console.log(`👤 Current user: ${data.user ? data.user.email : 'Not logged in'}`);
    }
    return true;
  } catch (error) {
    console.log(`❌ Supabase connection failed: ${error.message}`);
    return false;
  }
}

// Test 3: Check if required DOM elements exist
function testDOMElements() {
  console.log("\n🎯 Testing DOM Elements:");
  
  const elements = {
    'Community Challenge Form': 'chCreateForm',
    'Community Post Form': 'postFormWrap', 
    'Challenge List': 'challengesList',
    'Posts List': 'postsList',
    'Trend Chart': 'trendChart',
    'History Table': 'historyTable',
    'Monthly Chart': 'monthlyChart',
    'Leaderboard Table': 'leaderboardTable'
  };
  
  Object.entries(elements).forEach(([name, id]) => {
    const element = document.getElementById(id);
    console.log(`${element ? '✅' : '❌'} ${name}: ${element ? 'Found' : 'Not found'}`);
  });
}

// Test 4: Test chart initialization
function testChartFunctionality() {
  console.log("\n📊 Testing Chart Functionality:");
  
  // Check if chart functions exist
  const functions = [
    'initializeTrendChart',
    'initializeMonthlyChart', 
    'loadUserChartData',
    'loadUserMonthlyData'
  ];
  
  functions.forEach(funcName => {
    const exists = typeof window[funcName] === 'function';
    console.log(`${exists ? '✅' : '❌'} ${funcName}: ${exists ? 'Available' : 'Missing'}`);
  });
}

// Test 5: Test download functionality
function testDownloadFunctions() {
  console.log("\n📥 Testing Download Functions:");
  
  const functions = [
    'downloadPDF',
    'downloadExcel',
    'generateCertificate'
  ];
  
  functions.forEach(funcName => {
    const exists = typeof window[funcName] === 'function';
    console.log(`${exists ? '✅' : '❌'} ${funcName}: ${exists ? 'Available' : 'Missing'}`);
  });
}

// Test 6: Test community functions
function testCommunityFunctions() {
  console.log("\n👥 Testing Community Functions:");
  
  const functions = [
    'createChallenge',
    'createPost',
    'loadChallenges',
    'loadPosts'
  ];
  
  functions.forEach(funcName => {
    const exists = typeof window[funcName] === 'function';
    console.log(`${exists ? '✅' : '❌'} ${funcName}: ${exists ? 'Available' : 'Missing'}`);
  });
}

// Main test runner
async function runAllTests() {
  console.log("🚀 Starting comprehensive test...\n");
  
  testLibrariesLoaded();
  await testSupabaseConnection();
  testDOMElements();
  testChartFunctionality();
  testDownloadFunctions();
  testCommunityFunctions();
  
  console.log("\n🎉 Test completed! Check results above.");
  console.log("\n💡 Tips:");
  console.log("- If libraries show 'Not loaded', wait a few seconds and run again");
  console.log("- DOM elements may not exist if you're not on the right page"); 
  console.log("- Some functions require user authentication to work properly");
  console.log("- Run 'testSpecificFeature()' functions to test individual features");
}

// Individual feature testers
window.testChallengeCreation = async function() {
  console.log("🏆 Testing Challenge Creation:");
  
  if (!currentUser) {
    console.log("❌ Please log in first to test challenge creation");
    return;
  }
  
  console.log("✅ User logged in, challenge creation should work");
  console.log("💡 Try creating a challenge through the UI");
};

window.testChartLoading = function() {
  console.log("📊 Testing Chart Loading:");
  
  if (typeof Chart === 'undefined') {
    console.log("❌ Chart.js not loaded yet");
    return;
  }
  
  const canvas = document.getElementById('trendChart') || document.getElementById('monthlyChart');
  if (!canvas) {
    console.log("❌ No chart canvas found on this page");
    return;
  }
  
  console.log("✅ Chart library loaded and canvas found");
  console.log("💡 Charts should initialize automatically");
};

window.testPDFGeneration = function() {
  console.log("📄 Testing PDF Generation:");
  
  if (typeof window.jspdf === 'undefined') {
    console.log("❌ jsPDF library not loaded yet");
    return;
  }
  
  if (!currentUser) {
    console.log("⚠️ Not logged in - PDFs will have limited data");
  }
  
  console.log("✅ PDF library loaded");
  console.log("💡 Try clicking a PDF download button");
};

// Test leaderboard data specifically
window.testLeaderboardData = async function() {
  console.log("🏆 Testing Leaderboard Data:");
  
  if (!supabase) {
    console.log("❌ Supabase not available");
    return;
  }
  
  try {
    // Check total records in carbon_data
    const { data: allData, error: allError } = await supabase
      .from('carbon_data')
      .select('user_id, total_co2');
    
    if (allError) throw allError;
    
    console.log(`✅ Total carbon_data records: ${allData?.length || 0}`);
    
    // Check unique users
    const uniqueUsers = new Set(allData?.map(row => row.user_id) || []);
    console.log(`👥 Unique users in database: ${uniqueUsers.size}`);
    
    // Show user breakdown
    const userBreakdown = {};
    allData?.forEach(row => {
      if (!userBreakdown[row.user_id]) {
        userBreakdown[row.user_id] = 0;
      }
      userBreakdown[row.user_id]++;
    });
    
    console.log("📊 User breakdown:");
    Object.entries(userBreakdown).forEach(([userId, count]) => {
      const isCurrentUser = userId === currentUser?.id;
      console.log(`  ${isCurrentUser ? '👤 (You)' : '👥'} ${userId}: ${count} records`);
    });
    
  } catch (error) {
    console.log(`❌ Error checking leaderboard data: ${error.message}`);
  }
};

// Test chart loading specifically
window.testChartLibraries = function() {
  console.log("📊 Testing Chart Libraries:");
  
  const libraries = [
    { name: "Chart.js", check: () => typeof Chart !== 'undefined' },
    { name: "jsPDF", check: () => typeof window.jspdf !== 'undefined' },
    { name: "jsPDF autoTable", check: () => typeof window.jspdf?.jsPDF?.prototype?.autoTable === 'function' }
  ];
  
  libraries.forEach(lib => {
    const loaded = lib.check();
    console.log(`${loaded ? '✅' : '❌'} ${lib.name}: ${loaded ? 'Loaded' : 'Not loaded'}`);
  });
  
  // Test chart canvas elements
  const canvases = ['trendChart', 'monthlyChart'];
  canvases.forEach(canvasId => {
    const canvas = document.getElementById(canvasId);
    console.log(`${canvas ? '✅' : '❌'} ${canvasId} canvas: ${canvas ? 'Found' : 'Not found'}`);
  });
};

// Export test functions to global scope
window.runAllTests = runAllTests;
window.testLibrariesLoaded = testLibrariesLoaded;
window.testSupabaseConnection = testSupabaseConnection;

// Auto-run tests when script loads
console.log("🔧 Test functions loaded! Run 'runAllTests()' to start testing.");
console.log("📋 Available commands:");
console.log("- runAllTests() - Run all tests");
console.log("- testLeaderboardData() - Check leaderboard data and users");
console.log("- testChartLibraries() - Test chart library loading");
console.log("- testChallengeCreation() - Test challenge creation");
console.log("- testChartLoading() - Test chart loading");  
console.log("- testPDFGeneration() - Test PDF generation");