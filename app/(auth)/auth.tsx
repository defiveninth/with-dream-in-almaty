import { useState } from 'react'
import { View, Text, TouchableOpacity, TextInput, Image, KeyboardAvoidingView, Alert } from 'react-native'
import { useAuthRequest } from 'expo-auth-session/providers/google'
import { CodeChallengeMethod, ResponseType } from 'expo-auth-session'

export default function LoginScreen() {
	const [email, setEmail] = useState('')

	const [request, response, promptAsync] = useAuthRequest({
		clientId: '94301005306-s6j1npidg2b2n77g2si33tih88aitc6h.apps.googleusercontent.com',
		androidClientId: "94301005306-s6j1npidg2b2n77g2si33tih88aitc6h.apps.googleusercontent.com",
		iosClientId: '',
		language: 'en',
		redirectUri: 'com.defiveninth.reminder:redirectUri:exp://10.0.3.42:8081/auth',
		responseType: ResponseType.Code
	})

	const handleLogin = () => console.log('Login with:', email)	

	const handleGoogleLogin = async () => {
		try {
			const result = await promptAsync()
			if (result.type === 'success') {
				const { id_token } = result.params
				console.log('Google login success! Token:', id_token)
				Alert.alert('Logged in with Google', `Token: ${id_token}`)
			} else {
				console.log('Google login failed:', result)
				console.log(response)
			}
		} catch (error) {
			console.error('Error during Google login:', error)
		}
	}

	return (
		<KeyboardAvoidingView behavior='padding' className="bg-primary flex-1">
			<View className="items-center justify-center flex-1 p-5">
				<Image
					source={{ uri: '/placeholder.svg?height=100&width=100' }}
					className="w-[100px] h-[100px] mb-[20px]"
				/>
				<Text className="text-white font-bold text-[28px] mb-[10px]">Start with Email</Text>
				<Text className="text-base text-white/80 text-center mb-[30px]">Enter your email to continue</Text>

				<TextInput
					className="w-full h-[50px] bg-white/20 rounded-[10px] px-[15px] text-[16px] text-white mb-[15px]"
					placeholder="Email"
					placeholderTextColor="rgba(255, 255, 255, 0.7)"
					value={email}
					onChangeText={setEmail}
					keyboardType="email-address"
					autoCapitalize="none"
				/>

				<TouchableOpacity className="w-full h-[50px] bg-white rounded-[10px] justify-center items-center mb-[20px]" onPress={handleLogin}>
					<Text className="text-primary text-[18px] font-bold">Next</Text>
				</TouchableOpacity>

				<View className="flex-row items-center w-full mb-[20px]">
					<View className="flex-1 h-[1px] bg-white/50" />
					<Text className="text-white px-[10px] text-[14px]">OR</Text>
					<View className="flex-1 h-[1px] bg-white/50" />
				</View>

				<TouchableOpacity
					className="w-full h-[50px] bg-white rounded-[10px] flex-row justify-center items-center"
					onPress={handleGoogleLogin}
					disabled={!request}
				>
					<Text className="text-[#333] text-[16px] font-semibold">Continue with Google</Text>
				</TouchableOpacity>
			</View>
		</KeyboardAvoidingView>
	)
}
