// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BasePulse {
    struct Pulse {
        address author;
        string text;
        uint8 statusType;
        uint256 timestamp;
        uint256 likes;
        uint256 confirms;
        bool archived;
    }

    address public owner;
    uint256 public pulseCount;
    uint256 public totalPulses;
    uint256 public maxTextLength = 180;
    uint256 public postPoints = 10;
    uint256 public likePoints = 1;
    uint256 public confirmPoints = 2;
    uint256 public referrerBonus = 15;
    uint256 public userBonus = 10;

    mapping(uint256 => Pulse) public pulses;
    mapping(address => uint256) public walletPulseCount;
    mapping(address => uint256) public walletLikeCount;
    mapping(address => uint256) public walletConfirmCount;
    mapping(address => uint256) public rewardPoints;
    mapping(address => address) public referralOf;

    event PulsePosted(uint256 indexed pulseId, address indexed author, string text, uint8 statusType, address indexed referrer);
    event PulseLiked(uint256 indexed pulseId, address indexed user, uint256 likes);
    event PulseConfirmed(uint256 indexed pulseId, address indexed user, uint256 confirms);
    event PulseArchived(uint256 indexed pulseId, bool archived);
    event PointsUpdated(uint256 postPoints, uint256 likePoints, uint256 confirmPoints, uint256 referrerBonus, uint256 userBonus);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function postPulse(string calldata text, uint8 statusType, address referrer) external returns (uint256 id) {
        bytes calldata b = bytes(text);
        require(b.length > 0 && b.length <= maxTextLength, "bad text");
        require(statusType < 4, "bad status");
        bool first = walletPulseCount[msg.sender] == 0;
        id = ++pulseCount;
        totalPulses = id;
        pulses[id] = Pulse(msg.sender, text, statusType, block.timestamp, 0, 0, false);
        walletPulseCount[msg.sender]++;
        rewardPoints[msg.sender] += postPoints;
        if (first && referrer != address(0)) {
            referralOf[msg.sender] = referrer;
            if (referrer != msg.sender) {
                rewardPoints[referrer] += referrerBonus;
                rewardPoints[msg.sender] += userBonus;
            }
        }
        emit PulsePosted(id, msg.sender, text, statusType, referrer);
    }

    function likePulse(uint256 pulseId) external {
        Pulse storage p = pulses[pulseId];
        require(p.author != address(0), "missing pulse");
        p.likes++;
        walletLikeCount[msg.sender]++;
        rewardPoints[msg.sender] += likePoints;
        emit PulseLiked(pulseId, msg.sender, p.likes);
    }

    function confirmPulse(uint256 pulseId) external {
        Pulse storage p = pulses[pulseId];
        require(p.author != address(0), "missing pulse");
        p.confirms++;
        walletConfirmCount[msg.sender]++;
        rewardPoints[msg.sender] += confirmPoints;
        emit PulseConfirmed(pulseId, msg.sender, p.confirms);
    }

    function archivePulse(uint256 pulseId, bool archived) external {
        Pulse storage p = pulses[pulseId];
        require(p.author != address(0), "missing pulse");
        require(p.author == msg.sender, "not author");
        p.archived = archived;
        emit PulseArchived(pulseId, archived);
    }

    function setPoints(uint256 _postPoints, uint256 _likePoints, uint256 _confirmPoints, uint256 _referrerBonus, uint256 _userBonus) external onlyOwner {
        postPoints = _postPoints;
        likePoints = _likePoints;
        confirmPoints = _confirmPoints;
        referrerBonus = _referrerBonus;
        userBonus = _userBonus;
        emit PointsUpdated(_postPoints, _likePoints, _confirmPoints, _referrerBonus, _userBonus);
    }

    function getPulse(uint256 pulseId) external view returns (Pulse memory) {
        return pulses[pulseId];
    }

    function getUser(address user) external view returns (uint256 posts, uint256 likes, uint256 confirms, uint256 points, address referrer) {
        return (walletPulseCount[user], walletLikeCount[user], walletConfirmCount[user], rewardPoints[user], referralOf[user]);
    }
}
