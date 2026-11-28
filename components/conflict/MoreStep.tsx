import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import ChoiceChips from '@/components/ChoiceChips';
import FormField from '@/components/FormField';
import SelectField from '@/components/form/SelectField';
import PhotoPicker from '@/components/report/PhotoPicker';
import {
  FORM_LOCATIONS,
  INFORMED_FIRST,
  MAX_CONFLICT_PHOTOS,
  PROTECTED_AREA_TYPES,
  RELIEF,
} from '@/lib/conflict';
import {
  BUFFER_ZONES,
  childrenOf,
  FORESTS,
  PARKS,
  Place,
  placeName,
  RANGE_POSTS,
} from '@/lib/places';
import type { Photo } from '@/lib/sighting';
import {
  PersonBlock,
  SectionTitle,
  StepProps,
  stepStyles,
  useOptions,
} from './shared';

interface MoreStepProps extends StepProps {
  photos: Photo[];
  onPhotosChange: (photos: Photo[]) => void;
  onBusyChange: (busy: boolean) => void;
}

export default function MoreStep({
  draft,
  update,
  problem,
  photos,
  onPhotosChange,
  onBusyChange,
}: MoreStepProps) {
  const { t, i18n } = useTranslation();
  const options = useOptions();
  const optional = t('form.optional');
  const byName = (list: Place[]) =>
    list
      .map((place) => ({
        value: place.id,
        label: placeName(place, i18n.language),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));

  const isPark = draft.protectedAreaType === 'PARK Area';
  const isForest = draft.protectedAreaType === 'Forest Area';
  const subAreas = isPark
    ? byName(childrenOf(BUFFER_ZONES, draft.protectedAreaId))
    : isForest
      ? byName(childrenOf(RANGE_POSTS, draft.protectedAreaId))
      : [];

  return (
    <View style={stepStyles.body}>
      <PhotoPicker
        label={t('conflict.more.photos')}
        hint={t('conflict.more.photosHint')}
        photos={photos}
        onChange={onPhotosChange}
        max={MAX_CONFLICT_PHOTOS}
        onBusyChange={onBusyChange}
      />
      <View style={{ height: 16 }} />

      <ChoiceChips
        label={t('conflict.more.informedFirst')}
        hint={optional}
        options={options(INFORMED_FIRST, 'informedFirst')}
        value={draft.informedFirst}
        onChange={(informedFirst) => update({ informedFirst })}
        onClear={() => update({ informedFirst: null })}
      />
      <ChoiceChips
        label={t('conflict.more.relief')}
        hint={optional}
        options={options(RELIEF, 'relief')}
        value={draft.relief}
        onChange={(relief) => update({ relief })}
        onClear={() => update({ relief: null })}
      />

      <ChoiceChips
        label={t('conflict.more.protectedArea')}
        hint={optional}
        options={options(PROTECTED_AREA_TYPES, 'protectedAreaTypes')}
        value={draft.protectedAreaType}
        onChange={(protectedAreaType) =>
          update({
            protectedAreaType,
            protectedAreaId: null,
            protectedSubAreaId: null,
          })
        }
        onClear={() =>
          update({
            protectedAreaType: null,
            protectedAreaId: null,
            protectedSubAreaId: null,
          })
        }
      />
      {isPark || isForest ? (
        <>
          <SelectField
            label={isPark ? t('conflict.more.park') : t('conflict.more.forest')}
            placeholder={
              isPark
                ? t('conflict.more.parkPick')
                : t('conflict.more.forestPick')
            }
            options={byName(isPark ? PARKS : FORESTS)}
            value={draft.protectedAreaId}
            onChange={(protectedAreaId) =>
              update({ protectedAreaId, protectedSubAreaId: null })
            }
            clearable
          />
          {subAreas.length ? (
            <SelectField
              label={
                isPark
                  ? t('conflict.more.bufferZone')
                  : t('conflict.more.rangePost')
              }
              hint={optional}
              placeholder={
                isPark
                  ? t('conflict.more.bufferZonePick')
                  : t('conflict.more.rangePostPick')
              }
              options={subAreas}
              value={draft.protectedSubAreaId}
              onChange={(protectedSubAreaId) => update({ protectedSubAreaId })}
              clearable
            />
          ) : null}
        </>
      ) : null}
      <FormField
        label={t('conflict.more.communityForest')}
        hint={optional}
        value={draft.communityForest}
        onChangeText={(communityForest) => update({ communityForest })}
        maxLength={255}
      />

      <FormField
        label={t('conflict.more.prevention')}
        hint={optional}
        value={draft.prevention}
        onChangeText={(prevention) => update({ prevention })}
        multiline
        maxLength={255}
      />
      <FormField
        label={t('conflict.more.notes')}
        hint={optional}
        value={draft.notes}
        onChangeText={(notes) => update({ notes })}
        multiline
        maxLength={255}
      />

      <ChoiceChips
        label={t('conflict.more.formLocation')}
        options={options(FORM_LOCATIONS, 'formLocations')}
        value={draft.formLocation}
        onChange={(formLocation) => update({ formLocation })}
        error={problem('formLocation')}
      />

      <SectionTitle>{t('conflict.more.informer')}</SectionTitle>
      <PersonBlock
        value={{ ...draft.informer, gender: null }}
        onChange={(patch) =>
          update({
            informer: {
              ...draft.informer,
              ...(patch.firstName !== undefined
                ? { firstName: patch.firstName }
                : null),
              ...(patch.lastName !== undefined
                ? { lastName: patch.lastName }
                : null),
            },
          })
        }
        problem={problem}
        prefix="informer"
        withGender={false}
      />
      <FormField
        label={t('conflict.more.phone')}
        hint={t('conflict.more.informerHint')}
        value={draft.informer.phone}
        onChangeText={(phone) =>
          update({ informer: { ...draft.informer, phone } })
        }
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={20}
        error={problem('informer.phone')}
      />
    </View>
  );
}
