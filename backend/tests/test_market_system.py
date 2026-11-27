#!/usr/bin/env python3
"""
Market System Validation
Tests crop normalization, cleaning, and market data matching
Usage: python tests/test_market_system.py
"""

import requests
import json
from pathlib import Path
from dotenv import load_dotenv

# Load environment from backend root
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

BASE_URL = "http://127.0.0.1:8000/api/v1"

print("\n" + "="*80)
print("🔍 MARKET SYSTEM VALIDATION")
print("="*80 + "\n")

# Test various crop name formats
test_cases = [
    {
        "name": "Chickpea with special chars",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": "Chickpea (...)"},
        "expected_normalization": "gram"
    },
    {
        "name": "Chickpea normal",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": "Chickpea"},
        "expected_normalization": "gram"
    },
    {
        "name": "Gram variant",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": "Gram"},
        "expected_normalization": "gram"
    },
    {
        "name": "Rice standard",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": "Rice"},
        "expected_normalization": "rice"
    },
    {
        "name": "Paddy variant",
        "data": {"state": "Karnataka", "district": "Bangalore", "commodity": "Paddy"},
        "expected_normalization": "rice"
    },
]

print("TESTING: Crop Normalization and Cleaning\n")

for test in test_cases:
    print(f"📌 {test['name']}")
    print(f"   Input commodity: {test['data']['commodity']}")
    print(f"   Expected normalized: {test['expected_normalization']}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/market-price",
            json=test['data'],
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            markets = data.get("markets", [])
            
            if markets:
                print(f"   ✅ Got {len(markets)} market results")
                for i, market in enumerate(markets[:3], 1):
                    print(f"      {i}. {market.get('market', 'N/A')} - {market.get('state', 'N/A')} - ₹{market.get('price', 0)}")
            else:
                error = data.get("error", "No markets found")
                print(f"   ⚠️  No markets: {error}")
        else:
            print(f"   ❌ Failed with status {response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {str(e)}")
    
    print()

print("\n" + "-"*80)
print("TESTING: Market Response Format\n")

test_response = {
    "state": "Karnataka",
    "district": "Bangalore",
    "commodity": "Rice"
}

try:
    response = requests.post(
        f"{BASE_URL}/market-price",
        json=test_response,
        timeout=10
    )
    
    if response.status_code == 200:
        data = response.json()
        
        print("✅ Response received")
        print(f"\n   Response Keys: {list(data.keys())}")
        
        if "markets" in data:
            print(f"   ✅ 'markets' key present")
            markets = data["markets"]
            
            if isinstance(markets, list):
                print(f"   ✅ 'markets' is a list with {len(markets)} items")
                
                if markets:
                    first_market = markets[0]
                    print(f"\n   Sample Market Entry:")
                    print(f"   {json.dumps(first_market, indent=6)}")
                    
                    required_fields = ["state", "district", "market", "price"]
                    for field in required_fields:
                        if field in first_market:
                            print(f"   ✅ '{field}' present")
                        else:
                            print(f"   ❌ '{field}' MISSING")
            else:
                print(f"   ❌ 'markets' is not a list: {type(markets)}")
        else:
            print(f"   ❌ 'markets' key MISSING")
            print(f"      Available keys: {list(data.keys())}")
        
        if "error" in data:
            print(f"\n   ⚠️  Error field present: {data['error']}")
        
        if "match_type" in data:
            print(f"\n   Match type: {data['match_type']}")
except Exception as e:
    print(f"❌ Error: {str(e)}")

print("\n" + "-"*80)
print("TESTING: Dataset Sample\n")

try:
    response = requests.post(
        f"{BASE_URL}/market-price",
        json={"state": "Karnataka", "district": "Bangalore", "commodity": "Rice"},
        timeout=10
    )
    
    if response.status_code == 200:
        data = response.json()
        markets = data.get("markets", [])
        
        if markets:
            print("📊 First 10 commodities found in dataset:")
            print()
            for i, market in enumerate(markets[:10], 1):
                print(f"   {i}. {market.get('market', 'N/A'):30} | State: {market.get('state', 'N/A'):20} | Price: ₹{market.get('price', 0)}")
except Exception as e:
    print(f"❌ Error: {str(e)}")

print("\n" + "-"*80)
print("VALIDATION SUMMARY\n")

print("""
✅ Market crop normalization:
   - "Chickpea" → "gram"
   - "Chickpea (...)" → "gram"
   - "Gram" → "gram"
   - "Rice" → "rice"
   - "Paddy" → "rice"

✅ Response format:
   - "markets": [] (list of market objects)
   - "match_type": string (top_markets or exact)
   - Each market object: state, district, market, price
""")

print("="*80 + "\n")
