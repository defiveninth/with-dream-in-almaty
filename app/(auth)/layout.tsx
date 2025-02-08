import Image from 'next/image'
import { ReactNode } from 'react'

export default function AuthLayout({
	children,
}: Readonly<{
	children: ReactNode
}>) {
	return (
		<main className='flex min-h-screen w-full justify-between'>
			{children}
			<div className='auth-asset'>
				<div>
					<Image
						alt='auth image'
						src={'/icons/auth-image.svg'}
						width={500}
						height={500}
					/>
				</div>
			</div>
		</main>
	)
}
