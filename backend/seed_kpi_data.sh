#!/bin/bash
# Seed tags, pipeline stages and assign to contacts for KPI data

TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"contato@integrasac.com.br","password":"12345678"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))")

if [ -z "$TOKEN" ]; then echo "Login failed"; exit 1; fi
echo "Token obtained."

API="http://localhost:8080"
AUTH="Authorization: Bearer $TOKEN"
CT="Content-Type: application/json"

# 1. Create Tags
echo "Creating tags..."
TAG_ATEND=$(curl -s -X POST "$API/tags" -H "$CT" -H "$AUTH" -d '{"name":"Atendimento","color":"#2196F3"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
TAG_URGENTE=$(curl -s -X POST "$API/tags" -H "$CT" -H "$AUTH" -d '{"name":"Urgente","color":"#F44336"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
TAG_PROP=$(curl -s -X POST "$API/tags" -H "$CT" -H "$AUTH" -d '{"name":"Proposição","color":"#FF9800"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
TAG_EVENTO=$(curl -s -X POST "$API/tags" -H "$CT" -H "$AUTH" -d '{"name":"Evento","color":"#9C27B0"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
TAG_LIDER=$(curl -s -X POST "$API/tags" -H "$CT" -H "$AUTH" -d '{"name":"Liderança","color":"#4CAF50"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
TAG_VIP=$(curl -s -X POST "$API/tags" -H "$CT" -H "$AUTH" -d '{"name":"VIP","color":"#E91E63"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)

echo "Tags created: Atendimento=$TAG_ATEND, Urgente=$TAG_URGENTE, Proposição=$TAG_PROP, Evento=$TAG_EVENTO, Liderança=$TAG_LIDER, VIP=$TAG_VIP"

# 2. Get all contact IDs
IDS=$(curl -s "$API/contacts/?pageNumber=1&searchParam=" -H "$AUTH" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for c in data.get('contacts', []):
    print(c['id'])
" 2>/dev/null)

ID_ARRAY=($IDS)
TOTAL=${#ID_ARRAY[@]}
echo "Found $TOTAL contacts."

# 3. Assign tags to contacts
echo "Assigning tags..."

# Atendimento: 15 contacts (IDs 1-15)
for i in $(seq 0 14); do
  CID=${ID_ARRAY[$i]}
  if [ -n "$CID" ] && [ -n "$TAG_ATEND" ]; then
    curl -s -X PUT "$API/contacts/$CID" -H "$CT" -H "$AUTH" -d "{\"tagIds\":[$TAG_ATEND]}" > /dev/null 2>&1
    echo -n "a"
  fi
done

# Urgente: 8 contacts (IDs 16-23)
for i in $(seq 15 22); do
  CID=${ID_ARRAY[$i]}
  if [ -n "$CID" ] && [ -n "$TAG_URGENTE" ]; then
    curl -s -X PUT "$API/contacts/$CID" -H "$CT" -H "$AUTH" -d "{\"tagIds\":[$TAG_URGENTE]}" > /dev/null 2>&1
    echo -n "u"
  fi
done

# Proposição: 10 contacts (IDs 24-33)
for i in $(seq 23 32); do
  CID=${ID_ARRAY[$i]}
  if [ -n "$CID" ] && [ -n "$TAG_PROP" ]; then
    curl -s -X PUT "$API/contacts/$CID" -H "$CT" -H "$AUTH" -d "{\"tagIds\":[$TAG_PROP]}" > /dev/null 2>&1
    echo -n "p"
  fi
done

# Evento: 12 contacts (IDs 34-45)
for i in $(seq 33 44); do
  CID=${ID_ARRAY[$i]}
  if [ -n "$CID" ] && [ -n "$TAG_EVENTO" ]; then
    curl -s -X PUT "$API/contacts/$CID" -H "$CT" -H "$AUTH" -d "{\"tagIds\":[$TAG_EVENTO]}" > /dev/null 2>&1
    echo -n "e"
  fi
done

# Liderança: 10 contacts (IDs 46-55)
for i in $(seq 45 54); do
  CID=${ID_ARRAY[$i]}
  if [ -n "$CID" ] && [ -n "$TAG_LIDER" ]; then
    curl -s -X PUT "$API/contacts/$CID" -H "$CT" -H "$AUTH" -d "{\"tagIds\":[$TAG_LIDER]}" > /dev/null 2>&1
    echo -n "l"
  fi
done

# VIP: 5 contacts (IDs 56-60)
for i in $(seq 55 59); do
  CID=${ID_ARRAY[$i]}
  if [ -n "$CID" ] && [ -n "$TAG_VIP" ]; then
    curl -s -X PUT "$API/contacts/$CID" -H "$CT" -H "$AUTH" -d "{\"tagIds\":[$TAG_VIP]}" > /dev/null 2>&1
    echo -n "v"
  fi
done

echo ""
echo "Done! Tags assigned to contacts."
echo "Summary: 15 Atendimento, 8 Urgente, 10 Proposição, 12 Evento, 10 Liderança, 5 VIP"
