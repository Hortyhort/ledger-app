# API dev notes

These examples assume you have an active NextAuth session cookie from logging in.
If you are on HTTPS, use `__Secure-next-auth.session-token` instead.

export AUTH_COOKIE="next-auth.session-token=YOUR_TOKEN"

Create a capture

curl -s -X POST "http://localhost:3000/api/captures" \
  -H "Content-Type: application/json" \
  -H "Cookie: $AUTH_COOKIE" \
  -d '{"type":"note","contentText":"Quarterly planning sync notes."}'

List captures

curl -s "http://localhost:3000/api/captures" \
  -H "Cookie: $AUTH_COOKIE"

List captures with search

curl -s "http://localhost:3000/api/captures?q=planning" \
  -H "Cookie: $AUTH_COOKIE"

Paginate captures

Use `nextCursor` from the previous list response.

curl -s "http://localhost:3000/api/captures?limit=2&cursor=BASE64_CURSOR" \
  -H "Cookie: $AUTH_COOKIE"

Patch a capture

curl -s -X PATCH "http://localhost:3000/api/captures/CAPTURE_ID" \
  -H "Content-Type: application/json" \
  -H "Cookie: $AUTH_COOKIE" \
  -d '{"title":"Updated title","type":"decision"}'

Delete a capture

curl -s -X DELETE "http://localhost:3000/api/captures/CAPTURE_ID" \
  -H "Cookie: $AUTH_COOKIE"
