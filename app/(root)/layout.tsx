import { ReactNode } from 'react'
import Image from 'next/image'
import MobileNav from '@/components/mobile-nav'
import Sidebar from '@/components/sidebar'

export default function Layout({
	children,
}: Readonly<{
	children: ReactNode
}>) {
	const loggedIn = { firstName: 'XBDURRXUF', lastName: 'I' }

	return (
		<main className="flex h-screen w-full font-inter">
			<Sidebar user={loggedIn} />

			<div className="flex size-full flex-col">
				<div className="root-layout">
					<Image src="/icons/logo.svg" width={30} height={30} alt="logo" />
					<div>
						<MobileNav user={loggedIn} />
					</div>
				</div>
				{children}
			</div>
		</main>
	)
}
