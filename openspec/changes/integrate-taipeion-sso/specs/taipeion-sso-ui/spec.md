## ADDED Requirements

### Requirement: Login page provides a TaipeiON SSO entry button
The Login page SHALL display a button labelled "使用 TaipeiON 登入". The button's behaviour depends on the configured `VITE_TAIPEION_SSO_URL`.

#### Scenario: TaipeiON URL is configured
- **GIVEN** `VITE_TAIPEION_SSO_URL` is a non-empty string
- **WHEN** the user clicks "使用 TaipeiON 登入"
- **THEN** the browser SHALL navigate to that URL via `window.location.href`

#### Scenario: TaipeiON URL is empty
- **GIVEN** `VITE_TAIPEION_SSO_URL` is empty or whitespace-only
- **THEN** the button SHALL be disabled
- **AND** the page SHALL display a hint「尚未設定 TaipeiON 入口」

### Requirement: `?jwt=` query is intercepted to the SSO callback page
The router SHALL intercept any navigation that carries a `jwt` query parameter and forward it to the SsoCallback page (`/sso`), preserving the `jwt` value.

#### Scenario: User lands on root with jwt query
- **WHEN** the user navigates to `/?jwt=abc.def.ghi`
- **THEN** the router SHALL replace the destination with `/sso?jwt=abc.def.ghi`

#### Scenario: User is already on SsoCallback
- **WHEN** the user is on `/sso?jwt=...` and a navigation occurs
- **THEN** the interceptor SHALL NOT re-redirect (avoid infinite loop)

### Requirement: SsoCallback completes login or routes back to Login on failure
The SsoCallback page SHALL call the backend SSO login endpoint and act on the result without rendering a binding UI in this phase.

#### Scenario: SSO login succeeds
- **WHEN** SsoCallback receives a `jwt` query and `userStore.loginWithTaipeionSso(jwt)` resolves
- **THEN** the page SHALL `router.replace('/')` to Dashboard

#### Scenario: SSO login fails for any reason
- **WHEN** SsoCallback receives a `jwt` query but the API call rejects (network error, USER_NOT_BOUND, USER_INACTIVE, SSO_VERIFICATION_FAILED, …)
- **THEN** the page SHALL `router.replace({ name: 'Login', query: { sso_error: <human-readable message> } })`
- **AND** the page SHALL NOT render any binding form
- **NOTE** Phase 2 will add a `state: 'bind'` branch when USER_NOT_BOUND is returned with a "pending binding" payload.

#### Scenario: SsoCallback is reached without jwt
- **WHEN** the page mounts and `route.query.jwt` is empty
- **THEN** the page SHALL `router.replace({ name: 'Login', query: { sso_error: '缺少 JWT 參數' } })`

### Requirement: Login page surfaces SSO failure messages
The Login page SHALL read `sso_error` from the route query, display it as an error notice, and clear the query after first render.

#### Scenario: Returning from failed SSO
- **WHEN** the user is redirected to `/login?sso_error=SSO 登入失敗`
- **THEN** the Login page SHALL show the message in its error region
- **AND** subsequently call `router.replace({ query: {} })` to remove the query so refresh does not re-show it

### Requirement: TaipeiON SSO is additive to password login
Existing username/password login SHALL continue to work unchanged.

#### Scenario: Password login still works
- **WHEN** the user submits the username/password form
- **THEN** behaviour SHALL match the pre-change implementation (same API, same store action, same redirect)
