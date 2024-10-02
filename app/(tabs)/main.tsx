import React from 'react'
import { View, Text } from 'react-native'
import { Link } from 'expo-router'

export default function Tabs() {
  return (
	<View>
	  <Text>Tabs</Text>
	  <Link href={'/_sitemap'}>Nav</Link>
	</View>
  )
}