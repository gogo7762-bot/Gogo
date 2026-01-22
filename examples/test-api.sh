#!/bin/bash

echo "🎵 Testing Yemeni AI Song Generator API"
echo "======================================"

# Test 1: Generate a traditional Yemeni song
echo "📡 Test 1: Generating Traditional Yemeni Song..."
response=$(curl -s -X POST http://localhost:3000/api/generate-song \
  -H "Content-Type: application/json" \
  -d '{
    "lyrics": "يا قلبي يا صابر على جفا حبيبك
يا ساكناً في القلب والروح طريقك
صبرك طويل وجرحك عميق يا أخي
لكن الله مع الصابرين سياتي",
    "style": "traditional",
    "tempo": "slow",
    "mood": "sad"
  }')

if echo "$response" | grep -q "success.*true"; then
    echo "✅ Song generated successfully!"
    echo "📝 Response preview:"
    echo "$response" | jq '.' | head -20
else
    echo "❌ Failed to generate song"
    echo "Error: $response"
fi

echo ""

# Test 2: Generate a folk Yemeni song
echo "📡 Test 2: Generating Folk Yemeni Song..."
response=$(curl -s -X POST http://localhost:3000/api/generate-song \
  -H "Content-Type: application/json" \
  -d '{
    "lyrics": "يا طير يا طاير فوق الجبال
يا حامل خبرات ويا ناقل الأحوال
أطلب منك لو تطير فوق دارهم
وتحيي لي من أحب ومن نارهم",
    "style": "folk",
    "tempo": "medium",
    "mood": "happy"
  }')

if echo "$response" | grep -q "success.*true"; then
    echo "✅ Song generated successfully!"
else
    echo "❌ Failed to generate song"
fi

echo ""

# Test 3: List all songs
echo "📡 Test 3: Listing all generated songs..."
response=$(curl -s http://localhost:3000/api/songs)

if echo "$response" | grep -q "songs"; then
    echo "✅ Songs retrieved successfully!"
    count=$(echo "$response" | jq '.songs | length')
    echo "📊 Total songs: $count"
else
    echo "❌ Failed to retrieve songs"
fi

echo ""
echo "======================================"
echo "🎉 All tests completed!"
echo "🌐 Open http://localhost:3000 in browser to use the web interface"