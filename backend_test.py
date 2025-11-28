import requests
import sys
import json
from datetime import datetime

class LeadManagementTester:
    def __init__(self, base_url="https://photo-lead-system.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.follower_token = None
        self.follower_id = None
        self.lead_id = None
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@ankitstudios.com", "password": "Admin@123"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def test_admin_me(self):
        """Test get current admin user"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get Admin Profile",
            "GET",
            "auth/me",
            200,
            headers=headers
        )
        if success:
            print(f"   Admin profile: {response.get('name')} ({response.get('role')})")
        return success

    def test_create_lead_follower(self):
        """Test creating a lead follower user"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        follower_data = {
            "email": f"follower_{datetime.now().strftime('%H%M%S')}@test.com",
            "name": "Test Follower",
            "password": "TestPass123!",
            "role": "lead_follower"
        }
        
        success, response = self.run_test(
            "Create Lead Follower",
            "POST",
            "auth/register",
            200,
            data=follower_data,
            headers=headers
        )
        if success:
            self.follower_id = response.get('id')
            print(f"   Follower created: {response.get('name')} (ID: {self.follower_id})")
            # Store follower credentials for login test
            self.follower_email = follower_data['email']
            self.follower_password = follower_data['password']
        return success

    def test_follower_login(self):
        """Test lead follower login"""
        success, response = self.run_test(
            "Lead Follower Login",
            "POST",
            "auth/login",
            200,
            data={"email": self.follower_email, "password": self.follower_password}
        )
        if success and 'access_token' in response:
            self.follower_token = response['access_token']
            print(f"   Follower token obtained: {self.follower_token[:20]}...")
            return True
        return False

    def test_get_users(self):
        """Test getting all users (admin only)"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "users",
            200,
            headers=headers
        )
        if success:
            print(f"   Found {len(response)} users")
        return success

    def test_get_followers(self):
        """Test getting lead followers"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get Lead Followers",
            "GET",
            "users/followers",
            200,
            headers=headers
        )
        if success:
            print(f"   Found {len(response)} lead followers")
        return success

    def test_create_lead(self):
        """Test creating a lead"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        lead_data = {
            "client_name": "Test Client",
            "event_date": "2025-02-15",
            "location": "Test Location",
            "contact_number": "+1234567890",
            "assigned_to": self.follower_id,
            "notes": "Test lead for automation"
        }
        
        success, response = self.run_test(
            "Create Lead",
            "POST",
            "leads",
            200,
            data=lead_data,
            headers=headers
        )
        if success:
            self.lead_id = response.get('id')
            print(f"   Lead created: {response.get('client_name')} (ID: {self.lead_id})")
        return success

    def test_get_leads_admin(self):
        """Test getting leads as admin"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get Leads (Admin)",
            "GET",
            "leads",
            200,
            headers=headers
        )
        if success:
            print(f"   Admin sees {len(response)} leads")
        return success

    def test_get_leads_follower(self):
        """Test getting leads as follower (should only see assigned)"""
        headers = {'Authorization': f'Bearer {self.follower_token}'}
        success, response = self.run_test(
            "Get Leads (Follower)",
            "GET",
            "leads",
            200,
            headers=headers
        )
        if success:
            print(f"   Follower sees {len(response)} assigned leads")
        return success

    def test_get_single_lead(self):
        """Test getting a single lead"""
        headers = {'Authorization': f'Bearer {self.follower_token}'}
        success, response = self.run_test(
            "Get Single Lead",
            "GET",
            f"leads/{self.lead_id}",
            200,
            headers=headers
        )
        if success:
            print(f"   Lead details: {response.get('client_name')}")
        return success

    def test_update_lead_status(self):
        """Test updating lead status"""
        headers = {'Authorization': f'Bearer {self.follower_token}'}
        update_data = {
            "status": "ringing",
            "notes": "Called client, waiting for response"
        }
        
        success, response = self.run_test(
            "Update Lead Status",
            "PATCH",
            f"leads/{self.lead_id}",
            200,
            data=update_data,
            headers=headers
        )
        if success:
            print(f"   Lead status updated to: {response.get('status')}")
        return success

    def test_get_lead_activities(self):
        """Test getting lead activity history"""
        headers = {'Authorization': f'Bearer {self.follower_token}'}
        success, response = self.run_test(
            "Get Lead Activities",
            "GET",
            f"leads/{self.lead_id}/activities",
            200,
            headers=headers
        )
        if success:
            print(f"   Found {len(response)} activities")
        return success

    def test_get_stats(self):
        """Test getting lead statistics"""
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get Stats (Admin)",
            "GET",
            "stats",
            200,
            headers=headers
        )
        if success:
            print(f"   Stats: {response}")
        return success

    def test_get_stats_follower(self):
        """Test getting stats as follower"""
        headers = {'Authorization': f'Bearer {self.follower_token}'}
        success, response = self.run_test(
            "Get Stats (Follower)",
            "GET",
            "stats",
            200,
            headers=headers
        )
        if success:
            print(f"   Follower stats: {response}")
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access"""
        success, response = self.run_test(
            "Unauthorized Access",
            "GET",
            "leads",
            401
        )
        return success

    def test_follower_cannot_create_lead(self):
        """Test that follower cannot create leads"""
        headers = {'Authorization': f'Bearer {self.follower_token}'}
        lead_data = {
            "client_name": "Unauthorized Lead",
            "event_date": "2025-02-15",
            "location": "Test Location",
            "contact_number": "+1234567890"
        }
        
        success, response = self.run_test(
            "Follower Cannot Create Lead",
            "POST",
            "leads",
            403,
            data=lead_data,
            headers=headers
        )
        return success

def main():
    print("🚀 Starting Lead Management System API Tests")
    print("=" * 60)
    
    tester = LeadManagementTester()
    
    # Test sequence
    tests = [
        tester.test_admin_login,
        tester.test_admin_me,
        tester.test_create_lead_follower,
        tester.test_follower_login,
        tester.test_get_users,
        tester.test_get_followers,
        tester.test_create_lead,
        tester.test_get_leads_admin,
        tester.test_get_leads_follower,
        tester.test_get_single_lead,
        tester.test_update_lead_status,
        tester.test_get_lead_activities,
        tester.test_get_stats,
        tester.test_get_stats_follower,
        tester.test_unauthorized_access,
        tester.test_follower_cannot_create_lead
    ]
    
    # Run all tests
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test {test.__name__} failed with exception: {str(e)}")
    
    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    success_rate = (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0
    print(f"📈 Success Rate: {success_rate:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())