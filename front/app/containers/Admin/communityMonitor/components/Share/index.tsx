import React, { useState } from 'react';

import {
  Box,
  Button,
  Icon,
  Input,
  Text,
  Title,
  colors,
} from '@citizenlab/cl2-component-library';

import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';

import Modal from 'components/UI/Modal';

import clHistory from 'utils/cl-router/history';

import FakeQrCode from './FakeQrCode';

// PROTOTYPE: nothing on this screen is saved. The links, counts and QR codes are made up.

interface ShareLink {
  id: string;
  name: string;
  tag: string | null;
  responses: number;
  fixed?: boolean;
}

// prototype data
const INITIAL_LINKS: ShareLink[] = [
  {
    id: 'general',
    name: 'General link',
    tag: null,
    responses: 142,
    fixed: true,
  },
  { id: '1', name: 'Local newspaper', tag: 'local-newspaper', responses: 585 },
  {
    id: '2',
    name: 'Newsletter December',
    tag: 'newsletter-december',
    responses: 238,
  },
  { id: '3', name: 'Facebook post', tag: 'facebook-post', responses: 96 },
  { id: '4', name: 'Library poster', tag: 'library-poster', responses: 57 },
];

// prototype data
const ON_PLATFORM = [
  { name: 'Popup on the homepage', responses: 214 },
  { name: 'Popup after taking part in a project', responses: 88 },
  { name: 'Community Monitor block on the homepage', responses: 56 },
  { name: 'Other pages of the platform', responses: 31 },
];

const toTag = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const ROW_GRID: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(170px, 1.1fr) minmax(200px, 2fr) 170px 260px',
  columnGap: 20,
  alignItems: 'center',
};

const Share = () => {
  const { data: project } = useCommunityMonitorProject({});
  const slug = project?.data.attributes.slug ?? 'community-monitor';
  const phaseId = project?.data.relationships.current_phase?.data?.id ?? '';

  const [links, setLinks] = useState(INITIAL_LINKS);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrLink, setQrLink] = useState<ShareLink | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const urlFor = (link: ShareLink) => {
    const base = `${window.location.origin}/projects/${slug}/surveys/new/${phaseId}`;
    return link.tag ? `${base}?utm_campaign=${link.tag}` : base;
  };

  const copy = (link: ShareLink) => {
    navigator.clipboard.writeText(urlFor(link)).catch(() => {});
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const addLink = () => {
    const name = newName.trim();
    if (!name) return;
    setLinks([
      ...links,
      { id: `${Date.now()}`, name, tag: toTag(name), responses: 0 },
    ]);
    setNewName('');
    setAdding(false);
  };

  const maxResponses = Math.max(...links.map((link) => link.responses), 1);
  const viaLinks = links.reduce((sum, link) => sum + link.responses, 0);
  const onPlatform = ON_PLATFORM.reduce((sum, row) => sum + row.responses, 0);
  const total = viaLinks + onPlatform;
  const best = [...links].sort((a, b) => b.responses - a.responses)[0];

  return (
    <Box mt="48px" pb="80px">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="flex-start"
      >
        <Box maxWidth="720px">
          <Title color="primary" mb="8px">
            Share
          </Title>
          <Text color="textSecondary" mt="0px">
            Give every channel its own link or QR code. Residents land straight
            in the survey, and you see which channel brought the most responses.
          </Text>
        </Box>
        <Button
          icon="plus-circle"
          buttonStyle="admin-dark"
          onClick={() => setAdding(true)}
        >
          Add a link
        </Button>
      </Box>

      <Box display="flex" gap="16px" mt="16px">
        {[
          { label: 'Responses this quarter', value: total.toLocaleString() },
          {
            label: 'Through your links and QR codes',
            value: `${viaLinks.toLocaleString()} (${Math.round(
              (viaLinks / total) * 100
            )}%)`,
          },
          { label: 'Best channel', value: best.name },
        ].map((stat) => (
          <Box
            key={stat.label}
            background={colors.white}
            border={`1px solid ${colors.borderLight}`}
            borderRadius="3px"
            px="24px"
            py="16px"
            flex="1"
          >
            <Text color="textSecondary" fontSize="s" m="0px">
              {stat.label}
            </Text>
            <Text color="primary" fontSize="xl" fontWeight="bold" m="0px">
              {stat.value}
            </Text>
          </Box>
        ))}
      </Box>

      <Box
        mt="24px"
        background={colors.white}
        border={`1px solid ${colors.borderLight}`}
        borderRadius="3px"
      >
        <Box
          style={ROW_GRID}
          px="24px"
          py="12px"
          borderBottom={`1px solid ${colors.borderLight}`}
        >
          {['Channel', 'Link', 'Responses this quarter', ''].map((heading) => (
            <Text key={heading} color="textSecondary" fontSize="s" m="0px">
              {heading}
            </Text>
          ))}
        </Box>

        {adding && (
          <Box
            display="flex"
            alignItems="center"
            gap="12px"
            px="24px"
            py="16px"
            background={colors.teal50}
            borderBottom={`1px solid ${colors.borderLight}`}
          >
            <Box flex="1" maxWidth="420px">
              <Input
                type="text"
                value={newName}
                onChange={setNewName}
                placeholder="Name of the channel, for example “Newsletter January”"
                autoFocus
              />
            </Box>
            <Button buttonStyle="admin-dark" onClick={addLink}>
              Create link
            </Button>
            <Button
              buttonStyle="text"
              onClick={() => {
                setAdding(false);
                setNewName('');
              }}
            >
              Cancel
            </Button>
          </Box>
        )}

        {links.map((link) => (
          <Box
            key={link.id}
            style={ROW_GRID}
            px="24px"
            py="16px"
            borderBottom={`1px solid ${colors.borderLight}`}
          >
            <Box>
              <Text color="primary" fontWeight="bold" m="0px">
                {link.name}
              </Text>
              {link.fixed && (
                <Text color="textSecondary" fontSize="s" m="0px">
                  Without a channel name
                </Text>
              )}
            </Box>
            <Text
              color="textSecondary"
              fontSize="s"
              m="0px"
              style={{
                fontFamily: 'monospace',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={urlFor(link)}
            >
              {urlFor(link).replace(/^https?:\/\//, '')}
            </Text>
            <Box>
              <Text color="primary" fontWeight="bold" m="0px">
                {link.responses.toLocaleString()}
              </Text>
              <Box
                mt="4px"
                h="6px"
                borderRadius="3px"
                background={colors.grey200}
              >
                <Box
                  h="6px"
                  borderRadius="3px"
                  background={colors.teal400}
                  w={`${(link.responses / maxResponses) * 100}%`}
                />
              </Box>
            </Box>
            <Box display="flex" justifyContent="flex-end" gap="8px">
              <Button
                buttonStyle="secondary-outlined"
                icon={copiedId === link.id ? 'check-circle' : 'link'}
                iconSize="18px"
                py="6px"
                px="12px"
                onClick={() => copy(link)}
              >
                {copiedId === link.id ? 'Link copied' : 'Copy link'}
              </Button>
              <Button
                buttonStyle="secondary-outlined"
                icon="download"
                iconSize="18px"
                py="6px"
                px="12px"
                onClick={() => setQrLink(link)}
              >
                QR code
              </Button>
            </Box>
          </Box>
        ))}

        <Box px="24px" py="12px">
          <Text color="textSecondary" fontSize="s" m="0px">
            A response counts for a link when the resident opened the survey
            through it.
          </Text>
        </Box>
      </Box>

      <Box display="flex" gap="24px" mt="24px" alignItems="stretch">
        <Box
          flex="1"
          background={colors.white}
          border={`1px solid ${colors.borderLight}`}
          borderRadius="3px"
          px="24px"
          py="20px"
        >
          <Title variant="h4" color="primary" mt="0px">
            On the platform itself
          </Title>
          {ON_PLATFORM.map((row) => (
            <Box
              key={row.name}
              display="flex"
              justifyContent="space-between"
              py="8px"
              borderBottom={`1px solid ${colors.grey200}`}
            >
              <Text m="0px">{row.name}</Text>
              <Text m="0px" fontWeight="bold" color="primary">
                {row.responses.toLocaleString()}
              </Text>
            </Box>
          ))}
        </Box>

        <Box
          flex="1"
          background={colors.white}
          border={`1px solid ${colors.borderLight}`}
          borderRadius="3px"
          px="24px"
          py="20px"
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
        >
          <Box>
            <Box display="flex" alignItems="center" gap="8px">
              <Icon name="code" fill={colors.primary} />
              <Title variant="h4" color="primary" my="0px">
                Put a question on your own website
              </Title>
            </Box>
            <Text color="textSecondary">
              Show the first question of the survey on the municipality’s
              website. Residents pick an answer there and finish the rest on the
              platform.
            </Text>
          </Box>
          <Box display="flex">
            <Button
              buttonStyle="secondary-outlined"
              icon="arrow-right"
              iconPos="right"
              onClick={() => clHistory.push('/admin/tools/widgets?tab=survey')}
            >
              Create a widget
            </Button>
          </Box>
        </Box>
      </Box>

      <Modal
        opened={!!qrLink}
        close={() => setQrLink(null)}
        width={460}
        header={`QR code: ${qrLink?.name ?? ''}`}
      >
        {qrLink && (
          <Box
            p="32px"
            display="flex"
            flexDirection="column"
            alignItems="center"
          >
            <FakeQrCode seed={qrLink.id} />
            <Text
              color="textSecondary"
              fontSize="s"
              textAlign="center"
              style={{ wordBreak: 'break-all' }}
            >
              {urlFor(qrLink)}
            </Text>
            <Text textAlign="center" mt="0px">
              For posters, flyers, letters and screens. Scanning it opens the
              survey directly.
            </Text>
            <Box display="flex" gap="8px">
              <Button buttonStyle="admin-dark" icon="download">
                Download PNG
              </Button>
              <Button buttonStyle="secondary-outlined" icon="download">
                Download SVG
              </Button>
            </Box>
          </Box>
        )}
      </Modal>
    </Box>
  );
};

export default Share;
