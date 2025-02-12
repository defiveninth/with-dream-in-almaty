"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Moon, SunMoon } from "lucide-react"

export default function ThemeToggle() {
	const { theme, setTheme } = useTheme()
	const [mounted, setMounted] = useState(false)

	useEffect(() => {
		setMounted(true)
	}, [])

	if (!mounted) return null

	return (
		<button
			onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
			className="p-5 hover:bg-[#eeeeee] dark:hover:bg-[#151515]"
			aria-label="Toggle Theme"
		>
			<ContentOfToggleButton theme={theme} />
		</button>
	)
}

const ContentOfToggleButton = ({ theme }: { theme?: string }) => {
	return theme === "dark" ? <SunMoon /> : <Moon />
}
