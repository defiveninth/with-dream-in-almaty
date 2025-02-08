import AuthForm from '@/components/auth-form'
import { getLoggedInUser } from '@/lib/actions/user.actions'

const SignUpPage = async () => {
  const loggedInUser = await getLoggedInUser()
  console.log(loggedInUser)

  return (
    <section className='flex-center size-full max-sm:px-6'>
      <AuthForm type="sign-up" />
    </section>
  )
}

export default SignUpPage