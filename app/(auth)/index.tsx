import { Link } from 'expo-router'
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function OnboardingScreen() {
	return (
		<SafeAreaView className='flex-1 bg-primary justify-between p-5'>
			<View className='items-center justify-center flex-1'>
				<Image
					source={{ uri: '/placeholder.svg?height=300&width=300' }}
					className='w-[200px] h-[200px] mb-10'
				/>
				<Text className='text-white font-bold text-[28px] mb-[10px]'>Let's Get Started</Text>
				<Text className='text-base text-white-80 text-center mb-[30px] px-5'>
					Easy way to manage all your time as easy as tapping your finger
				</Text>
				<View className='flex-row justify-center items-center'>
					<View style={[styles.activeDot]} className='w-2 h-2 rounded-[4px] bg-white-50 mx-1' />
					<View className='w-2 h-2 rounded-[4px] bg-white-50 mx-1' />
					<View className='w-2 h-2 rounded-[4px] bg-white-50 mx-1' />
				</View>
			</View>
			<Link asChild href={'/(auth)/auth'}>
				<TouchableOpacity className='bg-white py-[15px] rounded-[10px] items-center'>
					<Text className='text-primary text-[18px] font-bold'>Get Started</Text>
				</TouchableOpacity>
			</Link>
		</SafeAreaView>
	)
}

const styles = StyleSheet.create({
	activeDot: {
		backgroundColor: 'white',
		width: 20,
	}
})