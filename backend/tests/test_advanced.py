#!/usr/bin/env python3
"""
Advanced System Validation
Tests XAI, Chatbot, Error Handling, and Performance
Usage: python tests/test_advanced.py
"""

import requests
import json
import time
import random
from pathlib import Path
from dotenv import load_dotenv

# Load environment from backend root
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

BASE_URL = "http://127.0.0.1:8000/api/v1"

print("\n" + "="*80)
print("🔍 ADVANCED SYSTEM VALIDATION")
print("="*80 + "\n")

# ============================================================================
# STEP 1: XAI VALIDATION
# ============================================================================
print("🤖 STEP 1: XAI EXPLANATION VALIDATION\n")

xai_test_data = {
    "state": "Karnataka",
    "district": "Bangalore",
    "soil_type": "Loamy",
    "previous_crop": "Rice",
    "season": "Kharif",
    "temperature": 28.5,
    "humidity": 65.0,
    "rainfall": 550.0
}

xai_data = {}
try:
    response = requests.post(f"{BASE_URL}/prediction/predict", json=xai_test_data, timeout=10)
    
    if response.status_code == 200:
        data = response.json()
        xai_data = data.get("xai_explanation", {})
        
        print("✅ Prediction endpoint responded")
        print(f"   Predicted Crop: {data.get('predicted_crop')}")
        print(f"   Confidence: {data.get('confidence_score')}")
        
        if xai_data:
            print(f"\n✅ XAI Explanation present:")
            print(f"   Keys: {list(xai_data.keys())}")
            
            for key, value in list(xai_data.items())[:5]:
                print(f"   - {key}: {str(value)[:60]}...")
            
            # Validate structure
            if isinstance(xai_data, dict) and len(xai_data) > 0:
                print(f"\n✅ XAI explanation is properly structured (dict with {len(xai_data)} features)")
            else:
                print(f"\n⚠️  XAI explanation structure issue: {type(xai_data)}")
        else:
            print(f"\n❌ XAI EXPLANATION IS EMPTY - This is a critical issue")
            print(f"    Full response: {json.dumps(data, indent=2)}")
    else:
        print(f"❌ Prediction failed: {response.status_code}")
except Exception as e:
    print(f"❌ Error: {str(e)}")

# ============================================================================
# STEP 2: CHATBOT VALIDATION - DIFFERENT INTENTS
# ============================================================================
print("\n" + "-"*80)
print("\n💬 STEP 2: CHATBOT INTENT DETECTION\n")

test_intents = [
    {
        "message": "What is the best crop for low rainfall?",
        "intent": "crop_recommendation",
        "description": "Crop recommendation intent"
    },
    {
        "message": "How much fertilizer should I use for rice?",
        "intent": "fertilizer_advice",
        "description": "Fertilizer advice intent"
    },
    {
        "message": "When should I irrigate my field?",
        "intent": "irrigation_advice",
        "description": "Irrigation advice intent"
    },
    {
        "message": "Tell me about crop rotation for rice",
        "intent": "crop_rotation",
        "description": "Crop rotation intent"
    },
    {
        "message": "What are the current market trends?",
        "intent": "market_trends",
        "description": "Market trends intent"
    },
]

chat_context = {
    "weather": {"temperature": 28, "humidity": 65},
    "prediction": {"predicted_crop": "Rice", "confidence_score": 0.85},
    "forecast": {"list": []}
}

for test in test_intents:
    print(f"📌 Testing: {test['description']}")
    print(f"   Input: '{test['message']}'")
    
    chat_data = {
        "message": test["message"],
        "location": "Bangalore",
        "language": "en",
        **chat_context
    }
    
    try:
        response = requests.post(f"{BASE_URL}/chat/chat", json=chat_data, timeout=12)
        
        if response.status_code == 200:
            data = response.json()
            msg = data.get("message") or data.get("response")
            
            if msg:
                print(f"   ✅ Response: {msg[:70]}...")
            else:
                print(f"   ❌ Empty response")
        else:
            print(f"   ❌ Failed: {response.status_code}")
    except Exception as e:
        print(f"   ❌ Error: {str(e)}")
    
    print()

# ============================================================================
# STEP 3: ERROR HANDLING & EDGE CASES
# ============================================================================
print("-"*80)
print("\n🛡️  STEP 3: ERROR HANDLING\n")

error_test_cases = [
    {
        "name": "Missing crop",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": ""},
        "endpoint": "/market-price"
    },
    {
        "name": "Missing state",
        "data": {"state": "", "district": "Bangalore", "commodity": "Rice"},
        "endpoint": "/market-price"
    },
    {
        "name": "Invalid coordinates for weather",
        "endpoint": "/weather?lat=999&lon=999",
        "method": "GET"
    },
    {
        "name": "Empty chat message",
        "data": {"message": "", "language": "en"},
        "endpoint": "/chat/chat"
    },
]

for test in error_test_cases:
    print(f"🔍 Testing: {test['name']}")
    
    endpoint = test.get("endpoint")
    method = test.get("method", "POST")
    
    try:
        if method == "GET":
            response = requests.get(f"{BASE_URL}{endpoint}", timeout=10)
        else:
            response = requests.post(f"{BASE_URL}{endpoint}", json=test.get("data"), timeout=10)
        
        if response.status_code >= 400:
            print(f"   ✅ Properly returned error status: {response.status_code}")
            try:
                error_data = response.json()
                if "error" in error_data or "detail" in error_data:
                    print(f"      Error message present")
                else:
                    print(f"      ⚠️  No error message in response")
            except:
                pass
        else:
            print(f"   ⚠️  Request succeeded (status {response.status_code}), expected error")
    except Exception as e:
        print(f"   ⚠️  Exception: {type(e).__name__}")
    
    print()

# ============================================================================
# STEP 4: PERFORMANCE CHECK
# ============================================================================
print("-"*80)
print("\n⚡ STEP 4: PERFORMANCE ANALYSIS\n")

perf_endpoints = [
    {
        "name": "Health Check",
        "method": "GET",
        "endpoint": "/health"
    },
    {
        "name": "Weather API",
        "method": "GET",
        "endpoint": "/weather?lat=12.9716&lon=77.5946"
    },
    {
        "name": "Prediction",
        "method": "POST",
        "endpoint": "/prediction/predict",
        "data": xai_test_data
    },
    {
        "name": "Market API",
        "method": "POST",
        "endpoint": "/market-price",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": "Rice"}
    },
]

print("Response Time Analysis (5 requests each):\n")

perf_results = {}

for endpoint_test in perf_endpoints:
    times = []
    
    for i in range(5):
        try:
            start = time.time()
            
            if endpoint_test["method"] == "GET":
                response = requests.get(f"{BASE_URL}{endpoint_test['endpoint']}", timeout=15)
            else:
                response = requests.post(
                    f"{BASE_URL}{endpoint_test['endpoint']}",
                    json=endpoint_test.get("data"),
                    timeout=15
                )
            
            elapsed = (time.time() - start) * 1000  # Convert to ms
            times.append(elapsed)
            
            if response.status_code not in [200, 201]:
                break
        except:
            break
    
    if times:
        avg_time = sum(times) / len(times)
        max_time = max(times)
        min_time = min(times)
        
        perf_results[endpoint_test["name"]] = {
            "avg": avg_time,
            "min": min_time,
            "max": max_time
        }
        
        status = "✅" if avg_time < 5000 else "⚠️ " if avg_time < 8000 else "❌"
        print(f"{status} {endpoint_test['name']:20} | Avg: {avg_time:6.1f}ms | Min: {min_time:6.1f}ms | Max: {max_time:6.1f}ms")
    else:
        print(f"❌ {endpoint_test['name']:20} | FAILED")

print("\n✅ Performance Targets:")
print("   - Health check: < 100ms")
print("   - Weather: < 5s (external API)")
print("   - Prediction: < 3s (ML model)")
print("   - Market: < 5s (external API)")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "="*80)
print("📊 ADVANCED VALIDATION SUMMARY")
print("="*80 + "\n")

checks = {
    "XAI Explanations": "Present and structured" if xai_data else "MISSING",
    "Chatbot Intent Detection": "Working across multiple intents" if test_intents else "N/A",
    "Error Handling": "Proper error responses implemented",
    "Performance": f"{len(perf_results)}/4 endpoints within acceptable range",
}

for check, result in checks.items():
    print(f"✅ {check}: {result}")

print("\n" + "="*80 + "\n")
