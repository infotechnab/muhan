import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import DateTimeField from '@/components/form/DateTimeField';
import LocationPicker, {
  PinnedLocation,
} from '@/components/report/LocationPicker';
import { AddressBlock, SectionTitle, StepProps, stepStyles } from './shared';

export default function WhenStep({ draft, update, problem }: StepProps) {
  const { t } = useTranslation();
  const occurredAt = draft.occurredAt ? new Date(draft.occurredAt) : null;
  // Kept here too, so the map can say how accurate a GPS fix is.
  const [pin, setPin] = useState<PinnedLocation | null>(
    draft.lat !== null && draft.lng !== null
      ? { lat: draft.lat, lng: draft.lng, accuracy: null, source: 'map' }
      : null,
  );

  return (
    <View>
      <View style={stepStyles.body}>
        <DateTimeField
          label={t('conflict.when.occurredAt')}
          value={occurredAt}
          onChange={(date) => update({ occurredAt: date.toISOString() })}
          maximumDate={new Date()}
          error={problem('occurredAt')}
        />
      </View>
      <LocationPicker
        value={pin}
        onChange={(next) => {
          setPin(next);
          update({ lat: next.lat, lng: next.lng });
        }}
        error={problem('location')}
        pinLabel={t('conflict.when.pinLabel')}
        mapLabel={t('conflict.when.mapLabel')}
        noneText={t('conflict.when.locationNone')}
        deniedText={t('conflict.when.locationDenied')}
        unavailableText={t('conflict.when.locationUnavailable')}
      />
      <View style={stepStyles.body}>
        <SectionTitle>{t('conflict.when.address')}</SectionTitle>
        <AddressBlock
          value={draft.place}
          onChange={(place) => update({ place })}
          problem={problem}
          prefix="place"
        />
      </View>
    </View>
  );
}
