'use client'

import { ArcElement, Chart as C, Legend, Tooltip } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'

C.register(ArcElement, Tooltip, Legend)
const DoughnutChart = ({ accounts }: DoughnutChartProps) => {
	const accountNames = accounts.map(acc => acc.name)
	const accountBalances = accounts.map(acc => acc.currentBalance)

	const data = {
		datasets: [
			{
				label: 'USD',
				data: accountBalances,
				backgroundColor: ['#008000', '#FB0101', '#1da1f2'],
			}
		],
		labels: accountNames,
	}

	return (
		<Doughnut
			data={data}
			options={{
				cutout: '60%',
				plugins: {
					legend: {
						display: false
					}
				}
			}}
		/>
	)
}

export default DoughnutChart