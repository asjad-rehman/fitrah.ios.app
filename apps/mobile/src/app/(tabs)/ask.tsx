import { Body, Card, Heading, Screen } from '../../design/ui';

export default function AskScreen() {
  return (
    <Screen>
      <Heading>Ask Sabilo</Heading>
      <Card>
        <Body>
          The assistant is currently unavailable. No answer or citation will be invented while
          source-grounded retrieval is unconfigured.
        </Body>
      </Card>
    </Screen>
  );
}
