'use server'

import { ID } from 'node-appwrite'
import { createAdminClient, createSessionClient } from '../appwrite'
import { cookies } from 'next/headers'
import { parseStringify } from '../utils'

export const signIn = async ({
	email,
	password,
}: signInProps) => {
	try {
		const { account } = await createAdminClient()
		const response = await account.createEmailPasswordSession(email, password)
		return parseStringify(response)
	} catch (error) {
		console.error('Error signing in:', error)
	}
}

export const signUp = async (userData: SignUpParams) => {
	const CS = await cookies()
	const { email, password, firstName, lastName } = userData

	try {
		const { account } = await createAdminClient()

		const newUserAccount = await account.create(
			ID.unique(),
			email,
			password,
			`${userData.firstName} ${lastName}`,
		)
		const session = await account.createEmailPasswordSession(email, password)

		CS.set("appwrite-session", session.secret, {
			path: "/",
			httpOnly: true,
			sameSite: "strict",
			secure: true,
		})

		return parseStringify(newUserAccount)
	} catch (error) {
		console.error('Error signing in:', error)
	}
}

export async function getLoggedInUser() {
	try {
		const { account } = await createSessionClient()
		const user = await account.get()

		return parseStringify(user)
	} catch (error) {
		return null
	}
}

export const logoutAccount = async () => {
	const CS = await cookies()
	try {
		const { account } = await createSessionClient()
		CS.delete('appwrite-session')
		account.deleteSession('current')
	} catch (error) {
		return null
	}
}