'use client'

import { ArcElement, Chart as C, Legend, Tooltip } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'

C.register(ArcElement, Tooltip, Legend)
const DoughnutChart = ({ accounts }: DoughnutChartProps) => {
	const data = {
		datasets: [
			{
				label: 'USD',
				data: [112, 273, 20],
				backgroundColor: ['#008000', '#FB0101', '#1da1f2'],
			}
		],
		labels: ['FreeDom Bank', 'Kaspi Bank', 'American Express Bank'],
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