import requests
import sys
import json
import time
from datetime import datetime

class EnergyManagementSystemTester:
    def __init__(self, base_url="https://smartenergyos.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                details = f"Expected {expected_status}, got {response.status_code}. Response: {response.text[:200]}"
                self.log_test(name, False, details)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        test_email = f"test_{int(time.time())}@example.com"
        test_password = "123456"
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={"email": test_email, "password": test_password}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Registered user: {test_email}")
            return True
        return False

    def test_user_login(self):
        """Test user login with provided credentials"""
        success, response = self.run_test(
            "User Login (test@example.com)",
            "POST",
            "auth/login",
            200,
            data={"email": "test@example.com", "password": "123456"}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Login successful for test@example.com")
            return True
        else:
            # Try registering the test user first
            print("   Test user doesn't exist, registering...")
            reg_success, reg_response = self.run_test(
                "Register test@example.com",
                "POST", 
                "auth/register",
                200,
                data={"email": "test@example.com", "password": "123456"}
            )
            
            if reg_success and 'access_token' in reg_response:
                self.token = reg_response['access_token']
                return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        if not self.token:
            self.log_test("Get Current User", False, "No token available")
            return False
            
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        
        if success and 'email' in response:
            print(f"   Current user: {response['email']}")
            return True
        return False

    def test_latest_metrics(self):
        """Test getting latest energy metrics"""
        if not self.token:
            self.log_test("Latest Metrics", False, "No token available")
            return False
            
        success, response = self.run_test(
            "Latest Energy Metrics",
            "GET",
            "metrics/latest",
            200
        )
        
        if success:
            required_fields = ['voltage', 'current', 'power', 'frequency', 'power_factor', 'energy_consumed', 'cost', 'timestamp']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log_test("Metrics Fields Validation", False, f"Missing fields: {missing_fields}")
                return False
            else:
                self.log_test("Metrics Fields Validation", True)
                print(f"   Voltage: {response['voltage']}V, Current: {response['current']}A")
                print(f"   Power: {response['power']}kW, Frequency: {response['frequency']}Hz")
                return True
        return False

    def test_metrics_history(self):
        """Test getting metrics history"""
        if not self.token:
            self.log_test("Metrics History", False, "No token available")
            return False
            
        success, response = self.run_test(
            "Metrics History (24h)",
            "GET",
            "metrics/history",
            200
        )
        
        if success and isinstance(response, list):
            if len(response) == 24:
                self.log_test("History Data Count", True, f"Got {len(response)} hours of data")
                
                # Check first item structure
                if response and all(field in response[0] for field in ['timestamp', 'energy_consumed', 'cost', 'power']):
                    self.log_test("History Data Structure", True)
                    return True
                else:
                    self.log_test("History Data Structure", False, "Missing required fields")
            else:
                self.log_test("History Data Count", False, f"Expected 24 hours, got {len(response)}")
        return False

    def test_devices_endpoint(self):
        """Test getting device list"""
        if not self.token:
            self.log_test("Devices Endpoint", False, "No token available")
            return False
            
        success, response = self.run_test(
            "Device List",
            "GET",
            "devices",
            200
        )
        
        if success and isinstance(response, list):
            device_count = len(response)
            self.log_test("Device Count", True, f"Found {device_count} devices")
            
            if response:
                device = response[0]
                required_fields = ['id', 'name', 'type', 'status', 'power_consumption', 'last_updated']
                missing_fields = [field for field in required_fields if field not in device]
                
                if missing_fields:
                    self.log_test("Device Structure", False, f"Missing fields: {missing_fields}")
                    return False
                else:
                    self.log_test("Device Structure", True)
                    print(f"   Sample device: {device['name']} ({device['type']}) - {device['status']}")
                    return True
        return False

    def test_unauthorized_access(self):
        """Test that protected endpoints require authentication"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success, _ = self.run_test(
            "Unauthorized Access Protection",
            "GET",
            "metrics/latest",
            401  # Should return 401 Unauthorized
        )
        
        # Restore token
        self.token = original_token
        return success

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        success, _ = self.run_test(
            "Invalid Login Protection",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@example.com", "password": "wrongpassword"}
        )
        return success

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Energy Management System Backend Tests")
        print(f"📍 Testing API at: {self.api_url}")
        print("=" * 60)

        # Authentication Tests
        print("\n📋 AUTHENTICATION TESTS")
        self.test_user_registration()
        self.test_user_login()
        self.test_get_current_user()
        self.test_invalid_login()
        self.test_unauthorized_access()

        # API Functionality Tests  
        print("\n📋 API FUNCTIONALITY TESTS")
        self.test_latest_metrics()
        self.test_metrics_history()
        self.test_devices_endpoint()

        # Print Summary
        print("\n" + "=" * 60)
        print(f"📊 TEST SUMMARY")
        print(f"   Total Tests: {self.tests_run}")
        print(f"   Passed: {self.tests_passed}")
        print(f"   Failed: {self.tests_run - self.tests_passed}")
        print(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = EnergyManagementSystemTester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'total_tests': tester.tests_run,
                'passed_tests': tester.tests_passed,
                'failed_tests': tester.tests_run - tester.tests_passed,
                'success_rate': (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'detailed_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())