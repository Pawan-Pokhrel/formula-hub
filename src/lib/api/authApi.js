import api, { SLOW_TIMEOUT_MS } from './api';

const body = async (answer) => (await answer).data;
// These wait for an email to be handed over.
const slow = { timeout: SLOW_TIMEOUT_MS };

const authApi = {
	register: (payload) => body(api.post('/auth/register', payload, slow)),
	verifyEmail: (payload) => body(api.post('/auth/verify-email', payload)),
	resendCode: (email) => body(api.post('/auth/resend-code', { email }, slow)),
	googleAuth: (credential, password) => body(api.post('/auth/google', { credential, password }, slow)),
	login: (payload) => body(api.post('/auth/login', payload)),
	/** Turns a session that a page kept itself into the cookie. */
	adoptSession: (token) => body(api.post('/auth/session', null, { headers: { Authorization: `Bearer ${token}` } })),
	forgotPassword: (email) => body(api.post('/auth/forgot-password/request', { email }, slow)),
	resetPassword: (payload) => body(api.post('/auth/forgot-password/reset', payload)),

	me: () => body(api.get('/users/me')),
	logout: () => body(api.post('/users/me/logout')),
	updateProfile: (changes) => body(api.patch('/users/me', changes)),
	uploadAvatar: (photo) => {
		const form = new FormData();
		form.append('file', photo, 'photo.jpg');
		return body(api.post('/users/me/avatar', form, slow));
	},
	requestEmailChange: (payload) => body(api.post('/users/me/email-change/request', payload, slow)),
	verifyEmailChange: (payload) => body(api.post('/users/me/email-change/verify', payload)),
	changePassword: (payload) => body(api.post('/users/me/change-password', payload)),
	signOutOthers: () => body(api.post('/users/me/sign-out-others')),
	deleteAccount: (proof) => body(api.post('/users/me/delete', proof, slow)),
};

export default authApi;
