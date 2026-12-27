import { Layout } from '../components/layout/Layout'
import { PageBleed } from '../components/layout/PageBleed'
import { FindOrderContent } from '../components/checkout/FindOrderContent'

export function FindOrderPage() {
  return (
    <Layout>
      <PageBleed>
        <FindOrderContent />
      </PageBleed>
    </Layout>
  )
}
