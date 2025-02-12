import { FC } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import ThemeToggle from '../theme-switcher'

const Header: FC = () => {
	return (
		<header className="flex justify-center w-full">
			<div className='container flex justify-between'>
				<Link href={'/'} className='flex items-center py-4 pl-5 pr-9 hover:bg-[#eeeeee] dark:hover:bg-[#151515]'>
					<Image
						alt=''
						src={'/logo.png'}
						width={50}
						height={50}
					/>
					<h1 className='font-semibold text-lg'>EliteDev Agency</h1>
				</Link>
			</div>
			<div>
				<ThemeToggle />
			</div>
		</header>
	)
}

export default Header
