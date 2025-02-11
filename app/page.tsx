"use client"

import { useTransition } from "react"

function fakeFetchVoid(): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      console.log("Hello, this is a fake response!")
      resolve()
    }, 5000)
  })
}

const HomePage = () => {
  const [isPending, startTransition] = useTransition()

  return (
    <div>
      <button
        onClick={() => {
          startTransition(() => fakeFetchVoid())
        }}
        disabled={isPending}
        className={isPending ? 'bg-red-500' : 'bg-blue-500'}
      >
        Fetch data
      </button>
    </div>
  )
}

export default HomePage