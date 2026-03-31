#!/bin/bash
TOKEN=$(curl -s -m 5 -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"email":"contato@integrasac.com.br","password":"12345678"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))" 2>/dev/null)
if [ -z "$TOKEN" ]; then echo "Login failed"; exit 1; fi
A="Authorization: Bearer $TOKEN"
C="Content-Type: application/json"
U="http://localhost:8080"

# Get tag IDs
echo "Getting tags..."
TAGS=$(curl -s -m 5 "$U/tags/list" -H "$A" 2>/dev/null)
T_ATEND=$(echo "$TAGS" | python3 -c "import sys,json; tags=json.load(sys.stdin); print(next((t['id'] for t in tags if t['name']=='Atendimento'),0))" 2>/dev/null)
T_URG=$(echo "$TAGS" | python3 -c "import sys,json; tags=json.load(sys.stdin); print(next((t['id'] for t in tags if t['name']=='Urgente'),0))" 2>/dev/null)
T_PROP=$(echo "$TAGS" | python3 -c "import sys,json; tags=json.load(sys.stdin); print(next((t['id'] for t in tags if 'Proposi' in t['name']),0))" 2>/dev/null)
T_EVT=$(echo "$TAGS" | python3 -c "import sys,json; tags=json.load(sys.stdin); print(next((t['id'] for t in tags if t['name']=='Evento'),0))" 2>/dev/null)
T_LID=$(echo "$TAGS" | python3 -c "import sys,json; tags=json.load(sys.stdin); print(next((t['id'] for t in tags if 'Lideran' in t['name']),0))" 2>/dev/null)
T_VIP=$(echo "$TAGS" | python3 -c "import sys,json; tags=json.load(sys.stdin); print(next((t['id'] for t in tags if t['name']=='VIP'),0))" 2>/dev/null)
echo "Tags: Atend=$T_ATEND Urg=$T_URG Prop=$T_PROP Evt=$T_EVT Lid=$T_LID VIP=$T_VIP"

# Get contact IDs as JSON array
echo "Getting contacts..."
CONTACT_IDS=$(curl -s -m 5 "$U/contacts/?pageNumber=1&searchParam=" -H "$A" 2>/dev/null | python3 -c "
import sys,json
ids = [c['id'] for c in json.load(sys.stdin).get('contacts',[])]
print(json.dumps(ids))
" 2>/dev/null)
echo "Contacts: $CONTACT_IDS" | head -c 80
echo "..."

# Split IDs into groups using python
python3 -c "
import json, subprocess, sys

ids = $CONTACT_IDS
token = '$TOKEN'
url = '$U'

def assign(contact_ids, tag_ids, label):
    data = json.dumps({'contactIds': contact_ids, 'tagIds': tag_ids})
    result = subprocess.run([
        'curl', '-s', '-m', '10', '-X', 'POST', f'{url}/contacts/assign-tags-bulk',
        '-H', 'Content-Type: application/json',
        '-H', f'Authorization: Bearer {token}',
        '-d', data
    ], capture_output=True, text=True)
    print(f'  {label}: {len(contact_ids)} contacts -> {result.stdout[:80]}')

# Atendimento: first 15
assign(ids[0:15], [$T_ATEND], 'Atendimento')
# Urgente: next 8
assign(ids[15:23], [$T_URG], 'Urgente')
# Proposição: next 10
assign(ids[23:33], [$T_PROP], 'Proposição')
# Evento: next 12
assign(ids[33:45], [$T_EVT], 'Evento')
# Liderança: next 10
assign(ids[45:55], [$T_LID], 'Liderança')
# VIP: next 5
assign(ids[55:60], [$T_VIP], 'VIP')

print('Done!')
"
