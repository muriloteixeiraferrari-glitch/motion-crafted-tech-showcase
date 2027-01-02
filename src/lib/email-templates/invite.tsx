import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>You've been invited to join {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={{ color: '#e96b26', fontSize: '18px', fontWeight: 700, margin: '0 0 32px', letterSpacing: '-0.5px' }}>Unnixa</Text>
        <Heading style={h1}>You've been invited</Heading>
        <Text style={text}>
          You've been invited to join{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          . Click the button below to accept the invitation and create your
          account.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Accept Invitation
        </Button>
        <Text style={footer}>
          If you weren't expecting this invitation, you can safely ignore this
          email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#ffffff', fontFamily: '-apple-system, BlinkMacSystemFont, Inter, Arial, sans-serif' }
const container = { padding: '48px 28px', maxWidth: '560px' }
const h1 = {
  fontSize: '30px',
  letterSpacing: '-0.8px',
  lineHeight: '1.2',
  fontWeight: 'bold' as const,
  color: '#242424',
  margin: '0 0 20px',
}
const text = {
  fontSize: '16px',
  color: '#55575d',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const link = { color: 'inherit', textDecoration: 'underline' }
const button = {
  backgroundColor: '#e96b26',
  color: '#ffffff',
  fontSize: '14px',
  border: '1px solid #e96b26',
  borderRadius: '16px',
  padding: '14px 24px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#666666', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #e96b26 !important; color: #ffffff !important; }
  }
  [data-ogsc] .dm-btn { background-color: #e96b26 !important; color: #ffffff !important; }
  [data-ogsb] .dm-btn { background-color: #e96b26 !important; color: #ffffff !important; }
`
