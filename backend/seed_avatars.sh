#!/bin/bash
# Update 70 contacts with fictional avatar images using DiceBear API

TOKEN=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"contato@integrasac.com.br","password":"12345678"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))")

if [ -z "$TOKEN" ]; then echo "Login failed"; exit 1; fi
echo "Token obtained. Updating avatars..."

API="http://localhost:8080/contacts"
AUTH="Authorization: Bearer $TOKEN"
CT="Content-Type: application/json"

# Get all contacts
CONTACTS=$(curl -s "$API/?pageNumber=1&searchParam=" -H "$AUTH" | python3 -c "
import sys, json
data = json.load(sys.stdin)
contacts = data.get('contacts', [])
for c in contacts:
    print(f\"{c['id']}|{c.get('name','')}|{c.get('gender','')}\")
" 2>/dev/null)

COUNT=0
while IFS='|' read -r id name gender; do
  if [ -z "$id" ]; then continue; fi
  
  # Use different DiceBear styles based on gender
  SEED=$(echo "$name" | sed 's/ /%20/g')
  if [ "$gender" = "feminino" ]; then
    AVATAR="https://api.dicebear.com/7.x/avataaars/svg?seed=${SEED}&top=longHair&accessories=prescription02&clotheColor=blue01"
  else
    AVATAR="https://api.dicebear.com/7.x/avataaars/svg?seed=${SEED}&top=shortFlat&facialHair=beardLight&clotheColor=gray01"
  fi
  
  curl -s -X PUT "$API/$id" -H "$CT" -H "$AUTH" \
    -d "{\"profilePicUrl\":\"$AVATAR\"}" > /dev/null 2>&1
  
  COUNT=$((COUNT + 1))
  echo -n "."
done <<< "$CONTACTS"

echo ""
echo "Done! $COUNT contacts updated with avatars."
