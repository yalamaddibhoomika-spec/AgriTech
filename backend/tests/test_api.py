#!/usr/bin/env python3
"""
Integration Health Check
Tests all critical API endpoints and validates backend functionality
Usage: python tests/test_api.py
"""

import requests
import json
import time
from pathlib import Path
from dotenv import load_dotenv
import os

# Load environment from backend root
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

BASE_URL = "http://127.0.0.1:8000/api/v1"
TIMEOUT = 10

print("\n" + "="*80)
print("🔍 AGRISEN BACKEND HEALTH CHECK")
print("="*80 + "\n")

# Test data
test_prediction_data = {
    "state": "Karnataka",
    "district": "Bangalore",
    "soil_type": "Loamy",
    "previous_crop": "Rice",
    "season": "Kharif",
    "temperature": 28.5,
    "humidity": 65.0,
    "rainfall": 550.0
}

test_market_data = {
    "state": "Karnataka",
    "district": "Bangalore",
    "commodity": "Rice"
}

test_chat_data = {
    "message": "What is the best crop for low rainfall conditions?",
    "location": "Bangalore",
    "language": "en",
    "lat": 12.9716,
    "lon": 77.5946,
    "weather": {"temperature": 28, "humidity": 65},
    "prediction": {"predicted_crop": "Rice", "confidence_score": 0.85},
    "forecast": {"list": []}
}

def test_endpoint(name, method, endpoint, data=None, description=""):
    """Test a single API endpoint"""
    url = f"{BASE_URL}{endpoint}"
    print(f"\n📍 Testing: {name}")
    if description:
        print(f"   Description: {description}")
    print(f"   Method: {method} | URL: {url}")
    
    try:
        if method == "GET":
            response = requests.get(url, timeout=TIMEOUT)
        elif method == "POST":
            response = requests.post(url, json=data, timeout=TIMEOUT)
        else:
            print(f"❌ Unknown method: {method}")
            return False
        
        print(f"   Status: {response.status_code}")
        
        if response.status_code in [200, 201]:
            try:
                resp_json = response.json()
                print(f"   ✅ SUCCESS")
                print(f"   Response Preview: {json.dumps(resp_json, indent=2)[:500]}...")
                return True
            except:
                print(f"   ✅ SUCCESS (non-JSON response)")
                return True
        else:
            print(f"   ❌ FAILED: {response.status_code}")
            print(f"   Response: {response.text[:200]}")
            return False
    
    except requests.exceptions.Timeout:
        print(f"   ❌ TIMEOUT after {TIMEOUT}s")
        return False
    except requests.exceptions.ConnectionError:
        print(f"   ❌ CONNECTION ERROR - Backend may not be running")
        return False
    except Exception as e:
        print(f"   ❌ ERROR: {str(e)}")
        return False

# ============================================================================
# STEP 1: Health Check
# ============================================================================
print("\n" + "="*80)
print("STEP 1️⃣: HEALTH & ROUTE VALIDATION")
print("="*80)

results = {}

results["health"] = test_endpoint(
    "Health Check",
    "GET",
    "/health",
    description="Verify backend is running and responsive"
)

# ============================================================================
# STEP 2: Prediction API
# ============================================================================
print("\n" + "-"*80)
results["prediction"] = test_endpoint(
    "Crop Prediction",
    "POST",
    "/prediction/predict",
    test_prediction_data,
    "Test ML model prediction with weather and soil data"
)

# ============================================================================
# STEP 3: Weather API
# ============================================================================
print("\n" + "-"*80)
results["weather"] = test_endpoint(
    "Current Weather",
    "GET",
    "/weather?lat=12.9716&lon=77.5946",
    description="Fetch current weather for given coordinates"
)

print("\n" + "-"*80)
results["forecast"] = test_endpoint(
    "Weather Forecast",
    "GET",
    "/weather/forecast?lat=12.9716&lon=77.5946",
    description="Fetch 5-day weather forecast"
)

# ============================================================================
# STEP 4: Market API
# ============================================================================
print("\n" + "-"*80)
results["market"] = test_endpoint(
    "Market Prices",
    "POST",
    "/market-price",
    test_market_data,
    "Fetch crop market prices from data.gov.in"
)

# ============================================================================
# STEP 5: Chat API
# ============================================================================
print("\n" + "-"*80)
results["chat"] = test_endpoint(
    "Chatbot Engine",
    "POST",
    "/chat/chat",
    test_chat_data,
    "Test HF/XAI hybrid chatbot with context"
)

# ============================================================================
# SUMMARY REPORT
# ============================================================================
print("\n" + "="*80)
print("📊 HEALTH CHECK SUMMARY")
print("="*80 + "\n")

passed = sum(1 for v in results.values() if v)
total = len(results)

for endpoint, passed_test in results.items():
    status = "✅" if passed_test else "❌"
    print(f"{status} {endpoint.upper():20} {'PASS' if passed_test else 'FAIL'}")

print(f"\n📈 OVERALL: {passed}/{total} endpoints working")
percentage = (passed / total * 100) if total > 0 else 0
print(f"⭐ System Health: {percentage:.0f}%")

if passed == total:
    print("\n🎉 ALL SYSTEMS GO! Backend is healthy and responsive.")
elif passed >= total * 0.8:
    print("\n⚠️  Most systems operational, but some issues detected. See details above.")
else:
    print("\n🚨 Critical issues detected. Backend may have problems.")

print("\n" + "="*80 + "\n")
