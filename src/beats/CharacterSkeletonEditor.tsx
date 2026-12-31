import { useEffect, useState, type ReactNode } from 'react';
import {
  SKELETON_SECTIONS,
  type Skeleton,
  type SkeletonFieldDef,
  type SkeletonSection,
} from '@sudobility/screenwriter_lib';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Pressable, Text, cn } from '@sudobility/ui/components';
import { FIELD_WEB_NO_AUTOCORRECT, FIELD_INLINE } from '../common';
import { useTexts } from '../host';
import { Field } from '../common/Field';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';

export interface CharacterSkeletonEditorProps {
  skeleton: Skeleton;
  /** A field was left with this value; `''` when it was removed. */
  onFieldCommit(key: string, value: string): void;
  /** Drawn inside the Social section, above its fields (the Aliases editor). */
  socialExtra?: ReactNode;
}

const WEB = UI_PLATFORM === 'web';

// Numbers and measures, where a spelling check only gets in the way.
const NO_SPELL_CHECK = ['age', 'height', 'weight'];

/**
 * One press per field, not a menu to open and then pick from: each chip
 * reveals its field directly.
 */
function AddFieldChips({
  fields,
  onAdd,
}: {
  fields: SkeletonFieldDef[];
  onAdd(key: string): void;
}) {
  const t = useTexts().skeletonEditor;
  return (
    <Box
      testID='skeleton-add-field-chips'
      className='mt-2 flex flex-row flex-wrap gap-1.5'
    >
      {fields.map(f => (
        <Pressable
          key={f.key}
          testID={`skeleton-add-field-${f.key}`}
          onClick={() => onAdd(f.key)}
          className={cn(
            'flex flex-row rounded-full border border-dashed border-border',
            WEB
              ? 'px-2 py-0.5 hover:border-muted-foreground hover:bg-muted'
              : 'px-2.5 py-1'
          )}
        >
          <Text size='xs' color='muted'>
            {fill(t.addField, { label: f.label })}
          </Text>
        </Pressable>
      ))}
    </Box>
  );
}

function SkeletonField({
  field,
  value,
  onCommit,
  onRemove,
}: {
  field: SkeletonFieldDef;
  value: string;
  onCommit(value: string): void;
  onRemove(): void;
}) {
  const t = useTexts().skeletonEditor;
  const [draft, setDraft] = useState(value);
  // A value that arrives from outside this form (Smart Paste, a collaborator) replaces the draft.
  useEffect(() => setDraft(value), [value]);
  return (
    // A `label` on the web: a press on the field's name puts focus in the field.
    <Box as='label' className={cn('flex flex-col', !WEB && 'gap-0.5')}>
      <Box className='flex flex-row gap-1'>
        <Text size='xs' color='muted'>
          {field.label}
        </Text>
        {field.required ? (
          <Text size='xs' color='danger'>
            {t.requiredMark}
          </Text>
        ) : null}
      </Box>
      <Box className='relative flex flex-col'>
        <Field
          testID={`skeleton-field-${field.key}`}
          autoCorrect={FIELD_WEB_NO_AUTOCORRECT}
          aria-label={field.label}
          multiline={field.multiline}
          rows={2}
          spellCheck={!NO_SPELL_CHECK.includes(field.key)}
          value={draft}
          onChange={setDraft}
          onBlur={() => onCommit(draft)}
          className={cn(
            FIELD_INLINE,
            WEB ? 'px-2 py-1' : 'px-2 py-1.5 text-[13px]',
            field.multiline && (WEB ? 'resize-y' : 'min-h-[44px]'),
            !field.required && (WEB ? 'pr-6' : 'pr-7')
          )}
        />
        {/* The remove control sits inside the field, as on a clearable input. */}
        {field.required ? null : (
          <Pressable
            testID={`skeleton-remove-${field.key}`}
            label={fill(t.removeField, { label: field.label })}
            onClick={onRemove}
            className={cn(
              'group absolute right-1.5 flex flex-row',
              WEB
                ? field.multiline
                  ? 'top-1.5'
                  : 'top-1/2 -translate-y-1/2'
                : 'top-1.5 p-0.5'
            )}
          >
            <Text
              className={cn(
                'text-muted-foreground',
                WEB
                  ? 'text-base leading-none group-hover:text-destructive'
                  : 'text-base leading-4'
              )}
            >
              {t.removeMark}
            </Text>
          </Pressable>
        )}
      </Box>
    </Box>
  );
}

/**
 * The structured skeleton form (Physical / Social / Psychological). Only Age
 * is required; every other field is optional and shown on demand (one
 * "+ {label}" chip per field of a section) instead of some thirty empty
 * inputs at once, and removable again (except Age), which clears the stored
 * value so the field does not come back by itself: a field is shown when it
 * has a stored value. Pure: the caller owns reading and writing the skeleton;
 * give this component a fresh `key` (entity id + stage id) when the subject
 * changes, so its "which fields are visible" state does not leak between
 * subjects.
 *
 * `socialExtra` is drawn inside the Social section, above its fields: the
 * caller passes the Aliases editor there when the skeleton is a character's
 * own (aliases belong to the entity, not to one life stage).
 *
 * Section titles, field labels and group headings come from
 * `SKELETON_SECTIONS` of `@sudobility/screenwriter_lib`.
 */
export function CharacterSkeletonEditor({
  skeleton,
  onFieldCommit,
  socialExtra,
}: CharacterSkeletonEditorProps) {
  const [visible, setVisible] = useState<Set<string>>(() => {
    const v = new Set<string>(['age']);
    for (const section of Object.values(SKELETON_SECTIONS)) {
      for (const f of section.fields) if (skeleton[f.key]?.trim()) v.add(f.key);
    }
    return v;
  });

  // A field filled from outside this form (Smart Paste, a collaborator) shows up without a remount.
  const filledKeys = Object.keys(skeleton)
    .filter(k => skeleton[k]?.trim())
    .sort()
    .join(',');
  useEffect(() => {
    const filled = filledKeys ? filledKeys.split(',') : [];
    setVisible(v =>
      filled.every(k => v.has(k)) ? v : new Set([...v, ...filled])
    );
  }, [filledKeys]);

  const removeField = (key: string) => {
    onFieldCommit(key, '');
    setVisible(v => {
      const next = new Set(v);
      next.delete(key);
      return next;
    });
  };

  return (
    <Box
      testID='skeleton-editor'
      className={cn('flex flex-col', WEB ? 'gap-6' : 'gap-5')}
    >
      {(
        Object.entries(SKELETON_SECTIONS) as [
          SkeletonSection,
          (typeof SKELETON_SECTIONS)[SkeletonSection],
        ][]
      ).map(([sectionKey, section]) => {
        const shown = section.fields.filter(f => visible.has(f.key));
        const remaining = section.fields.filter(f => !visible.has(f.key));
        let lastGroup: string | undefined;
        return (
          <Box
            key={sectionKey}
            testID='skeleton-section'
            as='section'
            data={{ section: sectionKey }}
            className={cn('flex flex-col', !WEB && 'gap-2')}
          >
            <DynamicText
              as='h4'
              className={cn(
                'text-xs font-semibold uppercase text-muted-foreground',
                WEB && 'mb-2'
              )}
            >
              {section.title}
            </DynamicText>
            {sectionKey === 'social' && socialExtra ? (
              <Box className={cn('flex flex-col', WEB && 'mb-3')}>
                {socialExtra}
              </Box>
            ) : null}
            <Box className={cn('flex flex-col', WEB ? 'gap-3' : 'gap-2')}>
              {shown.map(f => {
                const showGroup =
                  f.group !== undefined && f.group !== lastGroup;
                lastGroup = f.group;
                return (
                  <Box key={f.key} className='flex flex-col'>
                    {showGroup ? (
                      <Text size='xs' color='muted' className='mb-1 italic'>
                        {f.group}
                      </Text>
                    ) : null}
                    <SkeletonField
                      field={f}
                      value={skeleton[f.key] ?? ''}
                      onCommit={value => onFieldCommit(f.key, value)}
                      onRemove={() => removeField(f.key)}
                    />
                  </Box>
                );
              })}
            </Box>
            {remaining.length > 0 ? (
              <AddFieldChips
                fields={remaining}
                onAdd={key => setVisible(v => new Set(v).add(key))}
              />
            ) : null}
          </Box>
        );
      })}
    </Box>
  );
}
