#!/bin/bash

rm -rf ./env-config.js
touch ./env-config.js

essential_vars=(
  "REACT_APP_BACKEND_URL"
  "REACT_APP_ENV_TOKEN"
  "REACT_APP_FACEBOOK_APP_SECRET"
  "REACT_APP_REQUIRE_BUSINESS_MANAGEMENT"
  "REACT_APP_NUMBER_SUPPORT"
  "NODE_ENV"
  "PORT"
)

echo "window.ENV = {" >>./env-config.js

for envvar in $(printenv | grep -E "^REACT_APP_" | sort); do
  key=$(echo $envvar | sed -r "s/REACT_APP_([^=]*)=.*/REACT_APP_\1/")
  value=$(echo $envvar | sed -r "s/REACT_APP_[^=]*=(.*)/\1/")
  echo "  $key: \"$value\"," >>./env-config.js
done

for var in "${essential_vars[@]}"; do
  nonprefixed=${var#REACT_APP_}
  value=$(printenv "$nonprefixed")

  if [ ! -z "$value" ]; then
    if ! grep -q "REACT_APP_$nonprefixed:" ./env-config.js; then
      echo "  $nonprefixed: \"$value\"," >>./env-config.js
    fi
  fi
done

echo "}" >>./env-config.js

if [ -d "./build" ]; then
  cp ./env-config.js ./build/env-config.js
fi

export NODE_ENV=production